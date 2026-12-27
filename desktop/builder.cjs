// How the finished desktop apps are packed.
module.exports = {
  appId: 'io.github.mohammadabedi1179.git-graph-ideas',
  electronVersion: require('electron/package.json').version,
  directories: { output: 'out', buildResources: '.' },
  files: ['dist/**', 'package.json'],
  electronLanguages: ['en-US', 'en'],
  artifactName: 'git-graph-ideas-${version}-${arch}.${ext}',
  linux: { syncDesktopName: true, target: ['deb', 'AppImage'], category: 'Development', icon: 'icon.png' },
  deb: { recommends: ['git'] },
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
