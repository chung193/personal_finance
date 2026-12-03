const walletIconUrls = Object.entries(
    import.meta.glob("../assets/icon/{*.png,*.jpg,*.jpeg,*.webp,*.svg}", {
        eager: true,
        query: "?url",
        import: "default",
    })
).reduce((icons, [path, src]) => {
    const fileName = path.slice(path.lastIndexOf("/") + 1)
    const nameWithoutExtension = fileName.replace(/\.[^.]+$/, "")

    icons[fileName] = src
    icons[nameWithoutExtension] = src
    return icons
}, {})

export function getWalletIconUrl(iconName) {
    if (typeof iconName !== "string" || !iconName) return undefined

    const nameWithoutExtension = iconName.replace(/\.[^.]+$/, "")
    return walletIconUrls[nameWithoutExtension] ?? walletIconUrls[iconName]
}
