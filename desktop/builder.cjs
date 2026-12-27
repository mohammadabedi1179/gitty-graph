// How the finished desktop apps are packed.
module.exports = {
  appId: 'io.github.mohammadabedi1179.gitty-graph',
  electronVersion: require('electron/package.json').version,
  directories: { output: 'out', buildResources: '.' },
  files: ['dist/**', 'package.json'],
  electronLanguages: ['en-US', 'en'],
  artifactName: 'gitty-graph-${version}-${arch}.${ext}',
  // Linux looks for the logo in these sizes, and ignores bigger ones.
  linux: { syncDesktopName: true, target: ['deb', 'AppImage'], category: 'Development', icon: 'icons' },
  // The app was called git-graph-ideas before, so this takes the place of an old copy.
  deb: {
    recommends: ['git'],
    fpm: ['--conflicts', 'git-graph-ideas', '--replaces', 'git-graph-ideas'],
  },
  // Signed without an Apple account, which is enough to run on your own Mac.
  mac: {
    target: ['dmg'],
    category: 'public.app-category.developer-tools',
    icon: 'icon.png',
    identity: '-',
    hardenedRuntime: false,
  },
  // The newer AppImage format, which does not need the old FUSE 2 library.
  toolsets: { appimage: '1.0.3' },
  publish: null,
};
