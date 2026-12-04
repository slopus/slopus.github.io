# Privacy Policy

Last updated: December 4, 2026

## About Happy

Happy is a free, open-source mobile and web client for Claude Code and Codex, released under the MIT License. The source code is publicly available, and anyone can inspect, modify, and distribute it according to the terms of the MIT License.

## Data Collection

Happy sends product analytics to PostHog so we can see which features people use, where onboarding loses people, and where the app breaks. This applies to the desktop, iOS, and Android apps.

- **What we record:** actions such as onboarding steps, sign-ins, messages sent (not their content), tasks created, and screens opened, plus app, operating-system, and device type.
- **IDs:** each install has a random ID. Events also carry an ID for the account you're using:
  - Happy Cloud: a hash of your server's ID and your user ID. Happy can match this to your Happy Cloud account. It links your activity in that account across desktop and phone. Events also carry a separate hash of the server's ID, which lets us group events by server and count people per server, and your role on that server (owner or member).
  - Happy relay account: an ID derived from your account's secret key. Happy can't match it to your account.
  - Your own computer: a hash of its agent's ID, and a separate hash that lets us group events by computer.
  - Self-hosted team servers: no account or server ID is sent.

  Until you save your profile on a Happy Cloud server, events use the install ID instead of the account hash, but the server hash is still sent. Happy Cloud events that belong to no server yet, such as signing in, carry the install ID and no server hash. On a computer whose Happy Agent is too old to report an ID, events use the install ID and no hash.

  Because the install ID stays the same, PostHog can see which accounts are used on the same device.
- **Never sent:** message content, prompts, code, file names or paths, names, emails, and project, bot, or account names.
- **Location:** we don't use your IP address for location. PostHog receives the IP address of each request.
- **Turning it off:** switch it off in Settings at any time. That stops sending at once and deletes the install ID.
- **Happy Agent**, the program that runs agents on your computer, sends no analytics.

This website, happy.engineering, records page views and clicks through PostHog, the same project as the app. It sets no cookies and stores nothing in your browser, so each visit is counted on its own; PostHog handles IP addresses according to our project settings.

## Encrypted Session Data

Your messages, code, and session data are encrypted on your device before they are sent. Happy's relay stores encrypted blobs only to synchronize your devices; it cannot read their contents.

To operate sync and notifications, Happy processes limited service metadata, including device, session, and message identifiers, timestamps, and push-notification tokens. This metadata is not your code or conversation content.

## Third-Party Services

Happy may connect to external AI services, such as Claude Code and Codex, based on your configuration. When using those services:

- You are subject to their respective privacy policies and terms of service
- Happy does not send your code or conversation content to PostHog
- Push-notification delivery uses Expo's push-notification service; push tokens are used only to deliver notifications

## Disclaimers

**We are not responsible for:**

- Any damages, losses, or issues arising from the use of Happy
- The accuracy, reliability, or performance of the software
- Any data loss or security breaches on your local device
- The behavior or policies of third-party AI services you choose to use

**Happy is provided "AS IS" without warranty of any kind.** Use at your own risk.

## Independence

Happy is an independent, community-driven project. **We are not associated with, affiliated with, or endorsed by Anthropic, Claude, or any other AI service providers.** Happy is a third-party client that works with various AI APIs.

## Open Source Commitment

As an open-source project under the MIT License:

- All source code is publicly auditable
- You can verify our privacy practices yourself
- You can modify and distribute the software freely
- Community contributions and security reviews are welcome

## Changes to Privacy Policy

Since Happy is open source, changes to this privacy policy will be reflected in the source code repository. We recommend checking the repository periodically for updates.

## Contact

For questions about this privacy policy or Happy in general, please visit our [GitHub repository](https://github.com/slopus) or open an issue in the project's issue tracker.

---

Happy — Free & Open Source Mobile and Web Client for Coding Agents

MIT Licensed · Community Driven · Privacy First
