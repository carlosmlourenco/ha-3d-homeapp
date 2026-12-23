# Connecting to Home Assistant

There are two separate connections:

| Connection | What it is for | How it signs in |
|---|---|---|
| Claude to Home Assistant, over MCP | Claude finds your entities, reads states and helps you set things up | Your Home Assistant login, or a long-lived token |
| Panel to Home Assistant | The page shows live states and, if you want, controls the home | Your Home Assistant login, on each device |

This repository contains the instructions, not the code for the second connection.

## 1. Connect Claude over MCP

Claude Code needs an HTTPS address for your Home Assistant, reachable from your computer.

1. In Home Assistant, open **Settings > System > AI**. If the **Model Context Protocol** card shows **Enable**, select it.
2. Next to **Main URL**, select **Copy URL**. It ends in `/api/mcp`.
3. Run these two commands with your own address. The second opens your browser, where you log in:

```
claude mcp add --transport http home-assistant https://YOUR-HOME-ASSISTANT/api/mcp
claude mcp login home-assistant
```

4. In Claude Code, run `/mcp` and check that `home-assistant` is connected.

The main URL can give Claude full control, including every entity and your automations. Next to **Main URL**, **Configure** lets you choose which tools it gets. See the [Home Assistant documentation](https://www.home-assistant.io/integrations/mcp_server/).

## 2. Use a long-lived token instead (optional)

Only needed for a program that cannot open a login page.

1. In Home Assistant, select your name, then **Security**, then **Create token** under **Long-lived access tokens**.
2. Copy it when it appears. Home Assistant shows it only once.
3. Add it to Claude Code:

```
claude mcp add --transport http home-assistant https://YOUR-HOME-ASSISTANT/api/mcp --header "Authorization: Bearer YOUR-TOKEN"
```

Treat the token like a password. It lasts 10 years and can do whatever your account can.

- Never paste it in a chat, an issue, a screenshot or this repository.
- Never write it in the panel page or in your house file. Anyone who opens the page could copy it.
- If it leaks, delete it in the same **Security** page. It stops working at once.

## 3. Choose where the panel lives

| | Dashboard inside Home Assistant | Separate page on your own server |
|---|---|---|
| Good for | Opening it in the Home Assistant app, at home and away | A full screen with only the panel |
| Sign-in | Already logged in | The page sends you to the Home Assistant login once per device |
| Extra work | None after setup | A small web server to keep running |
| Watch out for | Files in `www` can be opened without a login | The browser keeps your session, so use only your own devices |

For the separate page, use the [Home Assistant login flow](https://developers.home-assistant.io/docs/auth_api/) and the [WebSocket API](https://developers.home-assistant.io/docs/api/websocket/). The page's address must be the same in `client_id` and `redirect_uri`.

With either option, keep your floor plan, location and entity list out of files that open without a login.

## 4. Before a button controls anything

- Start with a panel that only shows states, and compare it with your home.
- Show "no data" when an entity is unavailable, never its last value.
- Ask for confirmation before opening doors or garages.
- Change what the page shows only after Home Assistant confirms it.
