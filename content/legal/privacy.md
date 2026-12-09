# Privacy Policy

Last updated: December 9, 2026

## About Happy

Happy is a free, open-source mobile and web client for Claude Code and Codex, released under the MIT License. The source code is publicly available, and anyone can inspect, modify, and distribute it according to the terms of the MIT License.

Happy Cloud is Happy for a team, hosted by us. It stores and processes more than the apps do, and [Happy Cloud](#happy-cloud) below covers what, why, and for how long.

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

On Happy's relay, which connects the phone apps to your own computer, your messages, code, and session data are encrypted on your device before they are sent. Happy's relay stores encrypted blobs only to synchronize your devices; it cannot read their contents.

To operate sync and notifications, Happy processes limited service metadata, including device, session, and message identifiers, timestamps, and push-notification tokens. This metadata is not your code or conversation content.

## Happy Cloud

Happy Cloud runs a team's server for it: its tasks, bots, feed, vaults, handbook and memory, and every agent's conversation. To do that, it reads and stores what the team puts in it. Happy Cloud content is not end-to-end encrypted the way the relay is.

### What we collect

- **Your account:** your email address, your name if your sign-in provides one, and the identity from the provider you sign in with (Apple, Google, GitHub, or a code sent to your email).
- **Your team:** its name and picture, its members, owners, groups, permissions, policies, and invitations.
- **What the team puts in:** every agent's conversation and its history, tasks, bots and their instructions, vault files, artifacts, attachments, the handbook, and memory.
- **Connected resources:** the team's computers, with the description each sends when it joins (operating system, CPU, memory, disks, GPUs, and the user its commands run as), the team's repository list and each checkout's branch, and the plugins the team installs.
- **Secrets and credentials:** model provider credentials, git credentials, plugin keys, and the secrets the team adds. They are sealed with AES-256-GCM under a key of the team's own, and no response, log, or tool result carries their values.
- **Usage:** tokens used per agent, provider, and model, and the actions recorded in the team's audit trail.
- **Payments:** a display summary of the card on file (type, brand, last four digits, expiry) and the team's credit balance and spending cap. Card numbers and codes are entered on Stripe's pages and never reach Happy Cloud.
- **Sign-in sessions:** a hash of each session's current refresh token, and when it was last used.

### How we use it

- To run the service: to run your team's agents, show the team its work, enforce its permissions and policies, and keep teams apart.
- To send each agent's turn to the model provider your team or you connected. Happy Cloud offers no model of its own.
- To bill for paid tools, prevent abuse, investigate security incidents, and answer support requests.
- We don't sell your data, use your content for advertising, or train models on it.

### Who can see it within your team

Every member reads the team's tasks, vaults, feed, artifacts, handbook, memory, repository list, and shared computers, and sees its usage. Each member's conversation with a bot is theirs alone; owners can't read it either. Holders of `audit.read`, owners by default, read the audit trail. Policies set by owners can narrow these defaults. [Roles, permissions & policies](/cloud/permissions/) has the details.

Memory may record facts about members and other people, with the evidence for each. Each person can turn memory off for themselves.

### Service providers

Happy Cloud shares data with these services, only as needed to run it:

- **Google Cloud** hosts Happy Cloud, its database, and its file storage, in the United States.
- **The model providers your team connects**, such as Anthropic, OpenAI, xAI, or Amazon Bedrock, receive each turn they run. Their own terms and privacy policies apply.
- **WorkOS** sends email sign-in codes. **Apple, Google, and GitHub** handle sign-in with their accounts.
- **Resend** delivers email from Happy Cloud.
- **Stripe** processes payments.
- **fal** and **ElevenLabs** receive the requests of the paid image, video, and audio tools, when your team's agents use them.
- **PostHog** receives the product analytics described in [Data Collection](#data-collection).
- **Plugins** your team installs, such as GitHub or Stripe, send what an agent's call needs to that plugin's service, with the key your team set up.

We may disclose data when the law requires it, to protect people or the service from harm, or as part of a merger or sale of the service, under this policy.

### Where it is stored

Happy Cloud stores data in the United States. If you use it from elsewhere, your data is transferred to and processed in the United States.

### How long we keep it

- Team content is kept while the team exists, until it is deleted.
- Removing a member ends their sessions with the team. What they added to the team stays with the team.
- A sign-in session unused for 30 days ends.
- Deleting a team hides it at once. We don't purge a deleted team's data automatically yet; to have it erased, contact us.
- Removing a secret, credential, or plugin deletes the credentials it held.

### Your choices and rights

You can see and change most of your data in the app. Depending on where you live, you may have the right to access, correct, export, or delete your personal data, or to object to how it is used. To use these rights, contact us. Content in a team belongs to the team: for a request about it, we may refer you to the team's owners.

### Security

Each team's data is kept apart in the database by row-level security, computers never hold git, plugin, or provider credentials, and commands run in a sandbox the operating system enforces. [Security on Happy Cloud](/cloud/security/) has the details. No service is perfectly secure; tell us at once if you think your account or team has been compromised.

### Children

Happy Cloud is not for children under 13, or under 16 where the law requires it. We don't knowingly collect their data, and delete it when we learn of it.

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

Since Happy is open source, changes to this privacy policy will be reflected in the source code repository. We recommend checking the repository periodically for updates. For a material change to how Happy Cloud handles your data, we'll notify Happy Cloud owners before it takes effect.

## Contact

For questions about this privacy policy or Happy in general, please visit our [GitHub repository](https://github.com/slopus) or open an issue in the project's issue tracker.

---

Happy — Free & Open Source Mobile and Web Client for Coding Agents

MIT Licensed · Community Driven · Privacy First
