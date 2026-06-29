import * as vscode from 'vscode';
import * as fs from 'fs';
import * as path from 'path';
import * as os from 'os';
import { execSync } from 'child_process';

let panelProvider: BranchNotesProvider | undefined;
let statusBarItem: vscode.StatusBarItem;
let lastBranch: string | undefined;

// Store notes in user home dir — completely invisible to git
const NOTES_DIR = path.join(os.homedir(), '.vscode-branch-notes');

function ensureNotesDir() {
  if (!fs.existsSync(NOTES_DIR)) {
    fs.mkdirSync(NOTES_DIR, { recursive: true });
  }
}

function getCurrentBranch(): string | undefined {
  try {
    const workspaceFolders = vscode.workspace.workspaceFolders;
    if (!workspaceFolders) { return undefined; }
    const cwd = workspaceFolders[0].uri.fsPath;
    const branch = execSync('git rev-parse --abbrev-ref HEAD', { cwd }).toString().trim();
    return branch === 'HEAD' ? undefined : branch;
  } catch {
    return undefined;
  }
}

function getNotePath(branch: string): string {
  const workspaceName = vscode.workspace.workspaceFolders?.[0]?.name ?? 'default';
  // sanitize branch name for use as filename
  const safeBranch = branch.replace(/[/\\:*?"<>|]/g, '_');
  const safeWorkspace = workspaceName.replace(/[/\\:*?"<>|]/g, '_');
  return path.join(NOTES_DIR, `${safeWorkspace}__${safeBranch}.md`);
}

function getNote(branch: string): string {
  const notePath = getNotePath(branch);
  if (fs.existsSync(notePath)) {
    return fs.readFileSync(notePath, 'utf8');
  }
  return '';
}

function saveNote(branch: string, content: string) {
  ensureNotesDir();
  const notePath = getNotePath(branch);
  fs.writeFileSync(notePath, content, 'utf8');
}

function clearNote(branch: string) {
  const notePath = getNotePath(branch);
  if (fs.existsSync(notePath)) {
    fs.unlinkSync(notePath);
  }
}

function updateStatusBar(branch: string | undefined) {
  if (!branch) {
    statusBarItem.hide();
    return;
  }
  const note = getNote(branch);
  const hasNote = note.trim().length > 0;
  const preview = note.trim().split('\n')[0].slice(0, 30);

  statusBarItem.text = hasNote
    ? `$(notebook) ${branch}: ${preview}${preview.length >= 30 ? '...' : ''}`
    : `$(notebook) ${branch}: no note`;
  statusBarItem.tooltip = hasNote
    ? `Branch Notes — click to open\n\n${note.trim()}`
    : `Branch Notes — click to add a note for ${branch}`;
  statusBarItem.show();
}

async function onBranchChange(branch: string) {
  const note = getNote(branch);
  updateStatusBar(branch);
  panelProvider?.refresh(branch, note);

  const config = vscode.workspace.getConfiguration('branchNotes');
  const showOnSwitch = config.get<boolean>('showOnSwitch', true);

  if (showOnSwitch && note.trim().length > 0) {
    const action = await vscode.window.showInformationMessage(
      `📝 Branch Notes — ${branch}`,
      { detail: note.trim().slice(0, 200), modal: false },
      'Open Note',
      'Dismiss'
    );
    if (action === 'Open Note') {
      vscode.commands.executeCommand('branchNotes.panel.focus');
    }
  }
}

// Poll for branch changes every 2 seconds
function startBranchWatcher(context: vscode.ExtensionContext) {
  const interval = setInterval(async () => {
    const branch = getCurrentBranch();
    if (branch && branch !== lastBranch) {
      lastBranch = branch;
      await onBranchChange(branch);
    }
  }, 2000);

  context.subscriptions.push({ dispose: () => clearInterval(interval) });
}

class BranchNotesProvider implements vscode.WebviewViewProvider {
  private _view?: vscode.WebviewView;
  private _branch: string = '';
  private _note: string = '';

  resolveWebviewView(webviewView: vscode.WebviewView) {
    this._view = webviewView;
    webviewView.webview.options = { enableScripts: true };
    webviewView.webview.html = this.getHtml(this._branch, this._note);

    webviewView.webview.onDidReceiveMessage(msg => {
      if (msg.type === 'save' && this._branch) {
        saveNote(this._branch, msg.content);
        updateStatusBar(this._branch);
        vscode.window.setStatusBarMessage('$(check) Branch note saved!', 2000);
      }
      if (msg.type === 'clear' && this._branch) {
        clearNote(this._branch);
        this._note = '';
        updateStatusBar(this._branch);
        this.refresh(this._branch, '');
      }
    });
  }

  refresh(branch: string, note: string) {
    this._branch = branch;
    this._note = note;
    if (this._view) {
      this._view.webview.html = this.getHtml(branch, note);
    }
  }

  getHtml(branch: string, note: string): string {
    const escaped = note.replace(/`/g, '\\`');
    return `<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="UTF-8">
<style>
  * { box-sizing: border-box; margin: 0; padding: 0; }
  body {
    font-family: var(--vscode-font-family);
    font-size: var(--vscode-font-size);
    color: var(--vscode-foreground);
    background: var(--vscode-sideBar-background);
    padding: 12px;
    display: flex;
    flex-direction: column;
    height: 100vh;
  }
  .branch-label {
    font-size: 11px;
    color: var(--vscode-descriptionForeground);
    margin-bottom: 6px;
    display: flex;
    align-items: center;
    gap: 6px;
  }
  .branch-name {
    color: var(--vscode-gitDecoration-modifiedResourceForeground);
    font-weight: bold;
    font-size: 12px;
  }
  textarea {
    flex: 1;
    width: 100%;
    background: var(--vscode-input-background);
    color: var(--vscode-input-foreground);
    border: 1px solid var(--vscode-input-border);
    border-radius: 4px;
    padding: 8px;
    font-family: var(--vscode-font-family);
    font-size: var(--vscode-font-size);
    resize: none;
    outline: none;
    line-height: 1.5;
  }
  textarea:focus {
    border-color: var(--vscode-focusBorder);
  }
  textarea::placeholder {
    color: var(--vscode-input-placeholderForeground);
  }
  .no-branch {
    color: var(--vscode-descriptionForeground);
    font-size: 12px;
    text-align: center;
    margin-top: 40px;
  }
  .actions {
    display: flex;
    gap: 6px;
    margin-top: 8px;
  }
  button {
    flex: 1;
    padding: 5px 10px;
    border: none;
    border-radius: 3px;
    cursor: pointer;
    font-size: 12px;
    font-family: var(--vscode-font-family);
  }
  .btn-save {
    background: var(--vscode-button-background);
    color: var(--vscode-button-foreground);
  }
  .btn-save:hover { background: var(--vscode-button-hoverBackground); }
  .btn-clear {
    background: var(--vscode-button-secondaryBackground);
    color: var(--vscode-button-secondaryForeground);
  }
  .btn-clear:hover { background: var(--vscode-button-secondaryHoverBackground); }
  .hint {
    font-size: 10px;
    color: var(--vscode-descriptionForeground);
    margin-top: 6px;
    text-align: center;
  }
</style>
</head>
<body>
${branch ? `
  <div class="branch-label">
    📝 Notes for branch <span class="branch-name">${branch}</span>
  </div>
  <textarea id="note" placeholder="What are you working on? What's left to do? What needs testing?&#10;&#10;These notes are private — invisible to git and your teammates.">${note}</textarea>
  <div class="actions">
    <button class="btn-save" onclick="save()">$(check) Save</button>
    <button class="btn-clear" onclick="clear()">Clear</button>
  </div>
  <div class="hint">Ctrl+S to save · Stored outside your repo</div>
` : `<div class="no-branch">No git branch detected.<br>Open a git repository to use Branch Notes.</div>`}

<script>
  const vscode = acquireVsCodeApi();
  const textarea = document.getElementById('note');

  function save() {
    vscode.postMessage({ type: 'save', content: textarea ? textarea.value : '' });
  }

  function clear() {
    if (textarea) { textarea.value = ''; }
    vscode.postMessage({ type: 'clear' });
  }

  // Ctrl+S to save
  document.addEventListener('keydown', e => {
    if ((e.ctrlKey || e.metaKey) && e.key === 's') {
      e.preventDefault();
      save();
    }
  });

  // Auto-save on typing after 1 second pause
  let saveTimer;
  if (textarea) {
    textarea.addEventListener('input', () => {
      clearTimeout(saveTimer);
      saveTimer = setTimeout(save, 1000);
    });
  }
</script>
</body>
</html>`;
  }
}

export function activate(context: vscode.ExtensionContext) {
  ensureNotesDir();

  // Status bar
  statusBarItem = vscode.window.createStatusBarItem(vscode.StatusBarAlignment.Left, 99);
  statusBarItem.command = 'branchNotes.panel.focus';
  context.subscriptions.push(statusBarItem);

  // Webview panel
  panelProvider = new BranchNotesProvider();
  context.subscriptions.push(
    vscode.window.registerWebviewViewProvider('branchNotes.panel', panelProvider)
  );

  // Commands
  context.subscriptions.push(
    vscode.commands.registerCommand('branchNotes.openNote', () => {
      vscode.commands.executeCommand('branchNotes.panel.focus');
    }),
    vscode.commands.registerCommand('branchNotes.clearNote', () => {
      const branch = getCurrentBranch();
      if (branch) {
        clearNote(branch);
        panelProvider?.refresh(branch, '');
        updateStatusBar(branch);
        vscode.window.showInformationMessage(`Branch note cleared for ${branch}`);
      }
    })
  );

  // Init with current branch
  const branch = getCurrentBranch();
  if (branch) {
    lastBranch = branch;
    const note = getNote(branch);
    updateStatusBar(branch);
    panelProvider.refresh(branch, note);
  }

  // Watch for branch changes
  startBranchWatcher(context);
}

export function deactivate() {}
