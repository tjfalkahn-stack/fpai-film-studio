import { slackChannel } from "@grok/agent-sdk/channels/slack";

export default slackChannel({
  envPrefix: "DROP_SCOUT",
  suggestedPromptsTitle: "Ask drop-scout",
  suggestedPrompts: [
    {
      title: "What's dropping",
      message: "What exclusive sneakers are dropping soon?",
    },
    {
      title: "Is this heat",
      message: "Is the next Jordan 1 collab heat, and where do I enter officially?",
    },
    {
      title: "Watch this pair",
      message: "Add Jordan 1 High collaborations to my watchlist.",
    },
  ],
});
