import * as vscode from 'vscode';
import * as fs from 'fs';
import * as path from 'path';
import * as os from 'os';

let notesFolder: string | undefined;
const DEFAULT_NOTEPADS_DIR = path.join(os.homedir(), '.cursor', 'notepads');

class NotesTreeProvider implements vscode.TreeDataProvider<vscode.TreeItem> {
  private _onDidChange = new vscode.EventEmitter<vscode.TreeItem | undefined>();
  onDidChangeTreeData = this._onDidChange.event;

  refresh() {
    this._onDidChange.fire(undefined);
  }

  getTreeItem(element: vscode.TreeItem): vscode.TreeItem {
    return element;
  }

  async getChildren(element?: vscode.TreeItem): Promise<vscode.TreeItem[]> {
    if (!notesFolder) return [];

    const dir = element
      ? path.join(notesFolder, (element.label as vscode.TreeItemLabel)?.label || '')
      : notesFolder;

    if (!fs.existsSync(dir) || !fs.statSync(dir).isDirectory()) return [];

    const entries = fs.readdirSync(dir)
      .filter(name => !name.startsWith('.'));  // 过滤隐藏文件

    const items: vscode.TreeItem[] = [];

    for (const name of entries) {
      const fullPath = path.join(dir, name);
      const stat = fs.statSync(fullPath);

      const label: vscode.TreeItemLabel = { label: name };
      const item = new vscode.TreeItem(
        label,
        stat.isDirectory() ? vscode.TreeItemCollapsibleState.Collapsed : vscode.TreeItemCollapsibleState.None
      );

      if (!stat.isDirectory()) {
        item.command = {
          command: 'vscode.open',
          title: 'Open',
          arguments: [vscode.Uri.file(fullPath)]
        };
        item.contextValue = 'file';
      } else {
        item.contextValue = 'folder';
      }

      items.push(item);
    }

    return items.sort((a, b) => {
      const aLabel = (a.label as vscode.TreeItemLabel)?.label || '';
      const bLabel = (b.label as vscode.TreeItemLabel)?.label || '';
      return aLabel.localeCompare(bLabel);
    });
  }
}

export function activate(context: vscode.ExtensionContext) {
  const provider = new NotesTreeProvider();
  const view = vscode.window.createTreeView('cursorGlobalNotepads', { 
    treeDataProvider: provider,
    showCollapseAll: true
  });

  // 初始化 + 首次安装提示
  const initFolder = async () => {
    // 关键：检查是否已初始化过
    const hasInitialized = context.globalState.get('cursorGlobalNotepads.initialized', false);
    if (hasInitialized) {
      // 已初始化 → 直接读取配置
      const configFolder = vscode.workspace.getConfiguration().get<string>('cursorGlobalNotepads.folder');
      if (configFolder && fs.existsSync(configFolder)) {
        notesFolder = configFolder;
      }
      return;
    }
  
    const status = vscode.window.setStatusBarMessage('D8GER NOTEPADS: Initializing...');
  
    try {
      const configFolder = vscode.workspace.getConfiguration().get<string>('cursorGlobalNotepads.folder');
      if (configFolder && fs.existsSync(configFolder)) {
        notesFolder = configFolder;
      } else {
        if (!fs.existsSync(DEFAULT_NOTEPADS_DIR)) {
          fs.mkdirSync(DEFAULT_NOTEPADS_DIR, { recursive: true });
          const welcomePath = path.join(DEFAULT_NOTEPADS_DIR, 'Welcome.md');
          if (!fs.existsSync(welcomePath)) {
            fs.writeFileSync(welcomePath, `# Welcome to D8GERNOTEPADS\n\nYour global notes are here.\n\nEnjoy!`);
          }
        }
        notesFolder = DEFAULT_NOTEPADS_DIR;
        await vscode.workspace.getConfiguration().update(
          'cursorGlobalNotepads.folder',
          notesFolder,
          vscode.ConfigurationTarget.Global
        );
      }
      provider.refresh();
  
      status.dispose();
      // 自动消失提示（3秒）
      vscode.window.showInformationMessage('D8GER NOTEPADS: Ready! Your notes are in ~/.cursor/notepads', { modal: false })
        .then(() => {}, () => {});
      
      // 标记已初始化
      await context.globalState.update('cursorGlobalNotepads.initialized', true);
    } catch (err) {
      status.dispose();
      vscode.window.showErrorMessage('D8ger NOTEPADS: Failed to initialize.');
    }
  };

  // 设置文件夹
  const setFolder = async () => {
    const folder = await vscode.window.showOpenDialog({
      canSelectFolders: true,
      canSelectFiles: false,
      canSelectMany: false,
      openLabel: 'Set as Notepads Folder',
      defaultUri: vscode.Uri.file(notesFolder || os.homedir())
    });
    if (folder?.[0]) {
      notesFolder = folder[0].fsPath;
      await vscode.workspace.getConfiguration().update(
        'cursorGlobalNotepads.folder',
        notesFolder,
        vscode.ConfigurationTarget.Global
      );
      provider.refresh();
    }
  };

  // 新建文件（保留您自定义文案）
  const newFile = async () => {
    if (!notesFolder) {
      vscode.window.showInformationMessage('Please set folder first.');
      return;
    }

    const input = await vscode.window.showInputBox({
      prompt: 'Enter note name (.md by default, and also surpport .mdx)',
      placeHolder: 'D8ger-Note'
    });

    if (!input) return;

    let fileName = input;
    if (!fileName.endsWith('.md') && !fileName.endsWith('.mdx')) {
      fileName += '.md';
    }

    const ext = path.extname(fileName).toLowerCase();
    if (ext !== '.md' && ext !== '.mdx') {
      vscode.window.showErrorMessage('Only .md and .mdx files are allowed.');
      return;
    }

    const filePath = path.join(notesFolder, fileName);
    if (fs.existsSync(filePath)) {
      vscode.window.showErrorMessage('File already exists.');
      return;
    }

    const baseName = path.basename(fileName, ext);
    const content = `# ${baseName}\n\n`;
    fs.writeFileSync(filePath, content);

    vscode.commands.executeCommand('vscode.open', vscode.Uri.file(filePath));
    provider.refresh();
  };

  // 删除文件（支持右键 + 选中即删）
  const deleteFile = async (item?: vscode.TreeItem) => {
    const target = item || view.selection[0];
    if (!target || target.contextValue !== 'file' || !notesFolder) return;

    const label = (target.label as vscode.TreeItemLabel)?.label || '';
    const filePath = path.join(notesFolder, label);
    const choice = await vscode.window.showWarningMessage(
      `Delete "${label}"?`,
      { modal: true },
      'Delete'
    );
    if (choice === 'Delete' && fs.existsSync(filePath)) {
      fs.unlinkSync(filePath);
      provider.refresh();
    }
  };

  // 注册命令（删除 triggerDelete）
  context.subscriptions.push(
    vscode.commands.registerCommand('cursorGlobalNotepads.setFolder', setFolder),
    vscode.commands.registerCommand('cursorGlobalNotepads.newFile', newFile),
    vscode.commands.registerCommand('cursorGlobalNotepads.refresh', () => provider.refresh()),
    vscode.commands.registerCommand('cursorGlobalNotepads.deleteFile', deleteFile)
  );

  // 启动初始化
  initFolder();
}

export function deactivate() {}