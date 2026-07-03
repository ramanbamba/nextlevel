import Foundation
import MediaPlayer
import SwiftUI

@MainActor
final class MusicPlayerManager: ObservableObject {
    static let shared = MusicPlayerManager()

    @Published var isAuthorized = false
    @Published var trackTitle: String = ""
    @Published var artistName: String = ""
    @Published var artwork: UIImage? = nil
    @Published var isPlaying = false
    @Published var authStatus: MPMediaLibraryAuthorizationStatus = .notDetermined

    private let player = MPMusicPlayerController.systemMusicPlayer

    init() {
        authStatus = MPMediaLibrary.authorizationStatus()
        isAuthorized = authStatus == .authorized
        if isAuthorized { activate() }
    }

    func requestAuthorization() {
        MPMediaLibrary.requestAuthorization { [weak self] status in
            DispatchQueue.main.async {
                self?.authStatus = status
                self?.isAuthorized = status == .authorized
                if status == .authorized { self?.activate() }
            }
        }
    }

    private func activate() {
        player.beginGeneratingPlaybackNotifications()
        updateNowPlaying()

        NotificationCenter.default.addObserver(
            self, selector: #selector(nowPlayingChanged),
            name: .MPMusicPlayerControllerNowPlayingItemDidChange, object: player)
        NotificationCenter.default.addObserver(
            self, selector: #selector(playbackStateChanged),
            name: .MPMusicPlayerControllerPlaybackStateDidChange, object: player)
    }

    @objc private func nowPlayingChanged() { updateNowPlaying() }
    @objc private func playbackStateChanged() {
        isPlaying = player.playbackState == .playing
    }

    private func updateNowPlaying() {
        let item = player.nowPlayingItem
        trackTitle = item?.title ?? ""
        artistName = item?.artist ?? ""
        isPlaying = player.playbackState == .playing
        if let art = item?.artwork {
            artwork = art.image(at: CGSize(width: 120, height: 120))
        } else {
            artwork = nil
        }
    }

    func toggle() {
        if isPlaying { player.pause() } else { player.play() }
    }
    func next() { player.skipToNextItem() }
    func previous() { player.skipToPreviousItem() }
}
