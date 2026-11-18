import { WallpaperProviderAdapter } from '../types';

export const claudeProvider: WallpaperProviderAdapter = {
  id: 'claude',
  matches: (url) => url.hostname === 'claude.ai',
  stylesheetPath: 'providers/claude.css',
  wallpaperViewportSelectors: ['main', '[role="main"]'],
  wallpaperViewportAnchorSelectors: '[data-testid="chat-input"], .ProseMirror',
  wallpaperSidebarSelectors: '.dframe-sidebar, aside[aria-label="Sidebar"], nav[aria-label="Sidebar"], aside',
  readingSelectors: '[data-testid="user-message"], [data-user-message-bubble="true"], .font-claude-response, .font-claude-response-body, .font-claude-message, .standard-markdown'
};
