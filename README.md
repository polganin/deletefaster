# deletefaster

An [Equicord](https://github.com/Equicord/Equicord) userplugin that adds a trash button to the chat bar. Click it to delete **all of your own messages** in the current DM or group DM. Click it again while it is running to stop.

Only messages you sent can be deleted. Other people's messages are left alone.

## Install

1. Copy `index.tsx` into `src/userplugins/deletefaster/index.tsx` in your Equicord checkout.
2. Build Equicord as usual.
3. Enable **deleteAllFaster** in Settings > Plugins.

## Usage

Open a DM or group DM and press the trash icon next to the chat bar. Confirm the dialog and it will page through the channel history and delete your messages one by one, pausing between requests to stay under the rate limit.

## Notes

- Deletion is permanent and cannot be undone.
- This is a userplugin, not part of Equicord itself.
- Bulk message deletion is automation of your own account and may conflict with Discord's Terms of Service. Use at your own risk.

## License

GPL-3.0-or-later. See [LICENSE](LICENSE).
