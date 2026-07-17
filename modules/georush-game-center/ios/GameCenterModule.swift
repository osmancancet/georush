import ExpoModulesCore
import GameKit
import UIKit

/// Dismisses the native Game Center UI when the player closes it. Without a
/// delegate the sheet has no working close button.
private class LeaderboardDelegate: NSObject, GKGameCenterControllerDelegate {
  static let shared = LeaderboardDelegate()

  func gameCenterViewControllerDidFinish(_ gameCenterViewController: GKGameCenterViewController) {
    gameCenterViewController.dismiss(animated: true)
  }
}

/**
 * A deliberately tiny GameKit bridge — authenticate, submit, show the board.
 *
 * Written locally rather than pulled from npm on purpose: every Game Center
 * package on npm is a hobby project, the best-coded one ships from a GitHub
 * repo that 404s, and the popular one still calls `GKScore.report()`, which
 * Apple deprecated in iOS 14. This is ~100 lines against Apple's own current
 * API, with no supply chain attached to a live app.
 */
public class GameCenterModule: Module {
  public func definition() -> ModuleDefinition {
    Name("GeoRushGameCenter")

    AsyncFunction("isAuthenticated") { () -> Bool in
      GKLocalPlayer.local.isAuthenticated
    }

    AsyncFunction("authenticate") { (promise: Promise) in
      DispatchQueue.main.async {
        let player = GKLocalPlayer.local
        if player.isAuthenticated {
          promise.resolve(true)
          return
        }
        // authenticateHandler fires more than once (first to hand us the
        // sign-in UI, later with the result), and resolving a Promise twice
        // traps. Settle exactly once.
        var settled = false
        player.authenticateHandler = { viewController, _ in
          if let viewController = viewController {
            Self.topViewController()?.present(viewController, animated: true)
            return
          }
          if settled { return }
          settled = true
          // Declining is not an error: the game must stay fully playable, so
          // this resolves false rather than rejecting.
          promise.resolve(GKLocalPlayer.local.isAuthenticated)
        }
      }
    }

    AsyncFunction("submitScore") { (score: Int, leaderboardID: String, promise: Promise) in
      guard GKLocalPlayer.local.isAuthenticated else {
        promise.reject("NOT_AUTHENTICATED", "Game Center is not signed in")
        return
      }
      // The current API. GKScore.report() has been deprecated since iOS 14.
      GKLeaderboard.submitScore(
        score,
        context: 0,
        player: GKLocalPlayer.local,
        leaderboardIDs: [leaderboardID]
      ) { error in
        if let error = error {
          promise.reject("SUBMIT_FAILED", error.localizedDescription)
        } else {
          promise.resolve(true)
        }
      }
    }

    AsyncFunction("presentLeaderboard") { (leaderboardID: String, promise: Promise) in
      DispatchQueue.main.async {
        // Deliberately NO isAuthenticated guard. GKLocalPlayer.isAuthenticated
        // stays false until the app is relaunched after a Settings sign-in, so
        // gating on it told signed-in players they weren't — the sheet itself
        // shows Apple's own sign-in UI when needed, which is always right.
        guard let top = Self.topViewController() else {
          promise.reject("NO_VIEW_CONTROLLER", "No view controller available to present from")
          return
        }
        let controller = GKGameCenterViewController(
          leaderboardID: leaderboardID,
          playerScope: .global,
          timeScope: .allTime
        )
        controller.gameCenterDelegate = LeaderboardDelegate.shared
        top.present(controller, animated: true) {
          promise.resolve(true)
        }
      }
    }
  }

  /// The frontmost presented controller, so our sheets don't get swallowed.
  private static func topViewController() -> UIViewController? {
    let scene = UIApplication.shared.connectedScenes
      .first { $0.activationState == .foregroundActive } as? UIWindowScene
    var top = scene?.keyWindow?.rootViewController
    while let presented = top?.presentedViewController {
      top = presented
    }
    return top
  }
}
