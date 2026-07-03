import Foundation
import HealthKit

@MainActor
final class HealthKitManager: ObservableObject {
    static let shared = HealthKitManager()
    private let store = HKHealthStore()

    @Published var todaySteps: Int = 0
    @Published var todayActiveKcal: Double = 0
    @Published var latestHeartRate: Double = 0
    @Published var sleepHoursLastNight: Double = 0
    @Published var restingHeartRate: Double = 0
    @Published var bodyMassKg: Double = 0
    @Published var hrv: Double = 0           // ms, morning HRV from last 24h
    @Published var weight7dAvgKg: Double = 0 // 7-day rolling average
    @Published var readiness: ReadinessLevel = .unknown
    @Published var authorized = false

    enum ReadinessLevel: String {
        case go       = "go"       // HRV high / normal
        case moderate = "moderate" // HRV slightly suppressed
        case recover  = "recover"  // HRV low, or poor sleep
        case unknown  = "unknown"
    }

    private let readTypes: Set<HKObjectType> = [
        HKQuantityType(.stepCount),
        HKQuantityType(.activeEnergyBurned),
        HKQuantityType(.heartRate),
        HKQuantityType(.restingHeartRate),
        HKQuantityType(.heartRateVariabilitySDNN),
        HKQuantityType(.bodyMass),
        HKCategoryType(.sleepAnalysis),
    ]
    private let writeTypes: Set<HKSampleType> = [HKObjectType.workoutType()]

    func requestAuthorization() async {
        guard HKHealthStore.isHealthDataAvailable() else { return }
        do {
            try await store.requestAuthorization(toShare: writeTypes, read: readTypes)
            authorized = true
            await refreshToday()
            setupObservers()
        } catch {
            authorized = false
        }
    }

    func refreshToday() async {
        let start = Calendar.current.startOfDay(for: .now)
        let predicate = HKQuery.predicateForSamples(withStart: start, end: .now)

        async let steps     = sum(.stepCount, unit: .count(), predicate: predicate)
        async let kcal      = sum(.activeEnergyBurned, unit: .kilocalorie(), predicate: predicate)
        async let hr        = latest(.heartRate, unit: HKUnit.count().unitDivided(by: .minute()))
        async let rhr       = latest(.restingHeartRate, unit: HKUnit.count().unitDivided(by: .minute()))
        async let mass      = latest(.bodyMass, unit: .gramUnit(with: .kilo))
        async let sleep     = sleepLastNight()
        async let hrvVal    = latestHRV()
        async let avgWeight = weight7dAverage()

        todaySteps = Int(await steps)
        todayActiveKcal = await kcal
        latestHeartRate = await hr
        restingHeartRate = await rhr
        bodyMassKg = await mass
        sleepHoursLastNight = await sleep
        hrv = await hrvVal
        weight7dAvgKg = await avgWeight

        readiness = computeReadiness(hrv: await hrvVal, sleep: await sleep)
    }

    // MARK: - Background observers (refresh widget snapshot when new health data arrives)

    private func setupObservers() {
        let types: [HKSampleType] = [
            HKQuantityType(.stepCount),
            HKQuantityType(.heartRateVariabilitySDNN),
            HKQuantityType(.bodyMass),
        ]
        for type in types {
            store.enableBackgroundDelivery(for: type, frequency: .hourly) { _, _ in }
            let query = HKObserverQuery(sampleType: type, predicate: nil) { [weak self] _, completion, _ in
                Task { @MainActor [weak self] in
                    await self?.refreshToday()
                }
                completion()
            }
            store.execute(query)
        }
    }

    // MARK: - Sleep: asleep intervals in 6pm–11am window

    private func sleepLastNight() async -> Double {
        let cal = Calendar.current
        let todayStart = cal.startOfDay(for: .now)
        let windowStart = cal.date(byAdding: .hour, value: -6, to: todayStart)!
        let windowEnd   = cal.date(byAdding: .hour, value: 11, to: todayStart)!
        let predicate = HKQuery.predicateForSamples(withStart: windowStart, end: windowEnd)

        return await withCheckedContinuation { cont in
            let query = HKSampleQuery(
                sampleType: HKCategoryType(.sleepAnalysis), predicate: predicate,
                limit: HKObjectQueryNoLimit, sortDescriptors: nil
            ) { _, samples, _ in
                let asleep = (samples as? [HKCategorySample] ?? []).filter {
                    HKCategoryValueSleepAnalysis.allAsleepValues.contains(
                        HKCategoryValueSleepAnalysis(rawValue: $0.value) ?? .inBed)
                }
                let seconds = asleep.reduce(0.0) { $0 + $1.endDate.timeIntervalSince($1.startDate) }
                cont.resume(returning: seconds / 3600)
            }
            self.store.execute(query)
        }
    }

    // MARK: - HRV: most recent SDNN reading within 48h (Apple Watch writes during sleep)
    // Requiring recency prevents stale data from locking the readiness banner to "recover" forever.

    private func latestHRV() async -> Double {
        await withCheckedContinuation { cont in
            let sort = NSSortDescriptor(key: HKSampleSortIdentifierEndDate, ascending: false)
            let cutoff = Date().addingTimeInterval(-48 * 3600)
            let predicate = HKQuery.predicateForSamples(withStart: cutoff, end: .now)
            let query = HKSampleQuery(
                sampleType: HKQuantityType(.heartRateVariabilitySDNN),
                predicate: predicate, limit: 1, sortDescriptors: [sort]
            ) { _, samples, _ in
                let ms = (samples?.first as? HKQuantitySample)?
                    .quantity.doubleValue(for: .secondUnit(with: .milli)) ?? 0
                cont.resume(returning: ms)
            }
            self.store.execute(query)
        }
    }

    // MARK: - 7-day body mass rolling average

    private func weight7dAverage() async -> Double {
        let cal = Calendar.current
        let end = Date()
        let start = cal.date(byAdding: .day, value: -7, to: end)!
        let predicate = HKQuery.predicateForSamples(withStart: start, end: end)
        let avg = await withCheckedContinuation { cont in
            let query = HKStatisticsQuery(
                quantityType: HKQuantityType(.bodyMass),
                quantitySamplePredicate: predicate,
                options: .discreteAverage
            ) { _, stats, _ in
                cont.resume(returning: stats?.averageQuantity()?.doubleValue(for: .gramUnit(with: .kilo)) ?? 0)
            }
            self.store.execute(query)
        }
        return avg
    }

    // MARK: - Readiness: HRV + sleep composite

    private func computeReadiness(hrv: Double, sleep: Double) -> ReadinessLevel {
        guard hrv > 0 else { return .unknown }
        // Sleep is a modifier only when we actually have data — missing sleep (no Watch overnight)
        // must not push a healthy HRV into .recover.
        let hasSleep = sleep > 0
        let poorSleep = hasSleep && sleep < 6.5
        if hrv >= 45 { return poorSleep ? .moderate : .go }
        if hrv >= 30 { return poorSleep ? .recover  : .moderate }
        return .recover
    }

    // MARK: - Shared query helpers

    private func sum(_ id: HKQuantityTypeIdentifier, unit: HKUnit, predicate: NSPredicate) async -> Double {
        await withCheckedContinuation { cont in
            let query = HKStatisticsQuery(
                quantityType: HKQuantityType(id),
                quantitySamplePredicate: predicate,
                options: .cumulativeSum
            ) { _, stats, _ in
                cont.resume(returning: stats?.sumQuantity()?.doubleValue(for: unit) ?? 0)
            }
            self.store.execute(query)
        }
    }

    private func latest(_ id: HKQuantityTypeIdentifier, unit: HKUnit) async -> Double {
        await withCheckedContinuation { cont in
            let sort = NSSortDescriptor(key: HKSampleSortIdentifierEndDate, ascending: false)
            let query = HKSampleQuery(
                sampleType: HKQuantityType(id), predicate: nil, limit: 1, sortDescriptors: [sort]
            ) { _, samples, _ in
                let value = (samples?.first as? HKQuantitySample)?.quantity.doubleValue(for: unit) ?? 0
                cont.resume(returning: value)
            }
            self.store.execute(query)
        }
    }

    /// Saves a finished gym session into Apple Health as a strength-training workout.
    func saveWorkout(day: String, start: Date, end: Date, volumeKg: Double) async {
        let config = HKWorkoutConfiguration()
        config.activityType = day == "cardio" ? .walking : .traditionalStrengthTraining
        let builder = HKWorkoutBuilder(healthStore: store, configuration: config, device: .local())
        do {
            try await builder.beginCollection(at: start)
            let metadata: [String: Any] = [
                HKMetadataKeyWorkoutBrandName: "Next Level",
                "day": day,
                "volumeKg": volumeKg,
            ]
            try await builder.addMetadata(metadata)
            try await builder.endCollection(at: end)
            try await builder.finishWorkout()
        } catch {
            // Non-fatal: session is already in SwiftData; Health sync is best-effort.
        }
    }
}
