module.exports = {
  packagerConfig: {
    asar: true,
    electronZipDir: process.env.ELECTRON_ZIP_DIR || undefined,
    // Base packaging validates the Web + Electron runtime path first.
    // Native mode keeps this dependency so its ABI boundary can be observed separately.
    ignore: [
      /[/\\]electron-deep-series([/\\]|$)/,
      ...(process.env.DESKLAB_INCLUDE_NATIVE === '1'
        ? []
        : [/[/\\]node_modules[/\\]better-sqlite3([/\\]|$)/]),
    ],
  },
  makers: [
    {
      name: '@electron-forge/maker-zip',
      config: {},
    },
  ],
}
