# Case Studio

The whole app is the single file `index.html`.

## Shipping changes: update BOTH places

The app lives in two places, and they do not sync with each other:

1. **GitHub:** https://github.com/aramakes/case-studio (branch `main`)
2. **Claude artifact:** https://claude.ai/artifact/2yCsozooDFvh8Rsfhv2wma

After any change to `index.html`, once the user wants it shipped:

1. Commit and push to `main`.
2. Republish `index.html` to the artifact URL above with the Artifact tool, passing that URL as `url` so the link stays the same. Read the live artifact first and merge any changes it has that the repo doesn't.

The job isn't finished until both are updated. Tell the user when each one is done.
