import SwiftUI
import MediaPlayer

// Compact music card shown during an active session.
// Authorization prompt shown inline if not yet granted.
struct MusicMiniPlayer: View {
    @ObservedObject private var music = MusicPlayerManager.shared

    var body: some View {
        Group {
            if music.authStatus == .notDetermined {
                unauthorizedView
            } else if music.isAuthorized {
                playerView
            }
            // If denied, hide entirely — don't nag
        }
    }

    // MARK: - Player (authorized)

    private var playerView: some View {
        HStack(spacing: 14) {
            // Album art
            Group {
                if let img = music.artwork {
                    Image(uiImage: img)
                        .resizable().scaledToFill()
                } else {
                    Image(systemName: "music.note")
                        .font(.system(size: 18, weight: .bold))
                        .foregroundStyle(Theme.muted)
                }
            }
            .frame(width: 44, height: 44)
            .background(Theme.surface2)
            .clipShape(RoundedRectangle(cornerRadius: 10))

            // Track info
            VStack(alignment: .leading, spacing: 2) {
                if music.trackTitle.isEmpty {
                    Text("Nothing playing")
                        .font(.body(13, weight: .semibold)).foregroundStyle(Theme.muted)
                } else {
                    Text(music.trackTitle)
                        .font(.body(14, weight: .bold)).foregroundStyle(Theme.text)
                        .lineLimit(1)
                    Text(music.artistName)
                        .font(.body(12)).foregroundStyle(Theme.muted)
                        .lineLimit(1)
                }
            }

            Spacer()

            // Transport controls
            HStack(spacing: 4) {
                controlBtn(icon: "backward.fill", action: music.previous)
                controlBtn(icon: music.isPlaying ? "pause.fill" : "play.fill", action: music.toggle)
                    .foregroundStyle(music.trackTitle.isEmpty ? Theme.muted : Theme.lime)
                controlBtn(icon: "forward.fill", action: music.next)
            }
        }
        .padding(.horizontal, 16).padding(.vertical, 12)
        .background(Theme.surface)
        .clipShape(RoundedRectangle(cornerRadius: 18))
        .overlay(RoundedRectangle(cornerRadius: 18).stroke(Theme.border, lineWidth: 1))
    }

    private func controlBtn(icon: String, action: @escaping () -> Void) -> some View {
        Button(action: action) {
            Image(systemName: icon)
                .font(.system(size: 16, weight: .bold))
                .foregroundStyle(Theme.text)
                .frame(width: 40, height: 40)
        }
        .buttonStyle(PressScale())
    }

    // MARK: - Not authorized yet

    private var unauthorizedView: some View {
        Button { music.requestAuthorization() } label: {
            HStack(spacing: 10) {
                Image(systemName: "music.note.list")
                    .font(.system(size: 16, weight: .bold)).foregroundStyle(Theme.lime)
                VStack(alignment: .leading, spacing: 2) {
                    Text("Music controls")
                        .font(.body(14, weight: .bold)).foregroundStyle(Theme.text)
                    Text("Tap to allow Apple Music access")
                        .font(.body(12)).foregroundStyle(Theme.muted)
                }
                Spacer()
                Image(systemName: "chevron.right")
                    .font(.system(size: 11, weight: .bold)).foregroundStyle(Theme.muted)
            }
            .padding(.horizontal, 16).padding(.vertical, 12)
            .background(Theme.surface)
            .clipShape(RoundedRectangle(cornerRadius: 18))
            .overlay(RoundedRectangle(cornerRadius: 18).stroke(Theme.border, lineWidth: 1))
        }
        .buttonStyle(PressScale())
    }
}
