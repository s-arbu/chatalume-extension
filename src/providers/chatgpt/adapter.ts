import { WallpaperProviderAdapter } from '../types';

export const chatgptProvider: WallpaperProviderAdapter = {
  id: 'chatgpt',
  matches: (url) => url.hostname === 'chatgpt.com',
  stylesheetPath: 'providers/chatgpt.css',
  wallpaperViewportSelectors: ['main', '[role="main"]'],
  wallpaperSidebarSelectors: '#stage-slideover-sidebar, #stage-sidebar, [data-testid="sidebar"], [data-testid="left-sidebar"], nav[aria-label="Chat history"]',
  readingSelectors: '[data-message-author-role], [data-turn="assistant"], [data-turn="user"], [data-conversation-role="assistant"], [data-conversation-role="user"], [data-user-message-bubble], main .markdown, main [data-markdown-text-style], main [data-dil-response], main .writing-block-editor .ProseMirror'
};
