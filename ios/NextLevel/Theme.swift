import SwiftUI

// Carries over the exact palette from the web app / coaching document.
enum Theme {
    static let bg       = Color(hex: 0x0c0c0b)
    static let surface  = Color(hex: 0x141413)
    static let surface2 = Color(hex: 0x1c1c1a)
    static let border   = Color(hex: 0x252522)
    static let lime     = Color(hex: 0xc8f135)
    static let orange   = Color(hex: 0xf07030)
    static let blue     = Color(hex: 0x4a9eff)
    static let green    = Color(hex: 0x3ecf6a)
    static let red      = Color(hex: 0xe84040)
    static let text     = Color(hex: 0xe8e4d8)
    static let muted    = Color(hex: 0x666660)
}

extension Color {
    init(hex: UInt) {
        self.init(
            red: Double((hex >> 16) & 0xff) / 255,
            green: Double((hex >> 8) & 0xff) / 255,
            blue: Double(hex & 0xff) / 255
        )
    }
}

extension Font {
    // Syne/Epilogue aren't bundled in v1 — heavy rounded system type keeps the editorial feel.
    static func heading(_ size: CGFloat) -> Font { .system(size: size, weight: .heavy, design: .default) }
    static func body(_ size: CGFloat, weight: Font.Weight = .regular) -> Font { .system(size: size, weight: weight) }
}

struct CardStyle: ViewModifier {
    func body(content: Content) -> some View {
        content
            .padding(16)
            .background(Theme.surface)
            .clipShape(RoundedRectangle(cornerRadius: 20))
            .overlay(RoundedRectangle(cornerRadius: 20).stroke(Theme.border, lineWidth: 1))
    }
}

extension View {
    func card() -> some View { modifier(CardStyle()) }
}
