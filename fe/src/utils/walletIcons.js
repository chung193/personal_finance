const walletIconAliases = {
    vp_logo: "vpbank-logo",
}

const walletIcons = Object.entries(
    import.meta.glob("../assets/icon/{*.png,*.jpg,*.jpeg,*.webp,*.svg}", {
        eager: true,
        query: "?url",
        import: "default",
    })
).reduce((icons, [path, src]) => {
    const fileName = path.slice(path.lastIndexOf("/") + 1)
    const nameWithoutExtension = fileName.replace(/\.[^.]+$/, "")
    const icon = { fileName, src }

    icons[fileName] = icon
    icons[nameWithoutExtension] = icon
    return icons
}, {})

function resolveWalletIcon(iconName) {
    if (typeof iconName !== "string" || !iconName) return undefined

    const nameWithoutExtension = iconName.replace(/\.[^.]+$/, "")
    const canonicalName = walletIconAliases[nameWithoutExtension] ?? nameWithoutExtension
    return walletIcons[canonicalName] ?? walletIcons[iconName]
}

export function getWalletIconFileName(iconName) {
    return resolveWalletIcon(iconName)?.fileName
}

export function getWalletIconUrl(iconName) {
    return resolveWalletIcon(iconName)?.src
}
