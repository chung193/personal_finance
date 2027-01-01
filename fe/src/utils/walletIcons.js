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
    if (isWalletPhoto(iconName)) return iconName
    return resolveWalletIcon(iconName)?.src
}

export function isWalletPhoto(icon) {
    return typeof icon === "string" && icon.length <= 24000 && icon.startsWith("data:image/jpeg;base64,")
}

export async function walletPhoto(file) {
    if (!/^image\/(png|webp|jpeg)$/.test(file.type) || file.size > 10 * 1024 * 1024) {
        throw new Error("Chọn ảnh JPG, PNG hoặc WebP tối đa 10 MB.")
    }
    const bitmap = await createImageBitmap(file)
    try {
        const canvas = document.createElement("canvas")
        canvas.width = canvas.height = 96
        const context = canvas.getContext("2d")
        context.fillStyle = "white"
        context.fillRect(0, 0, 96, 96)
        const side = Math.min(bitmap.width, bitmap.height)
        context.drawImage(bitmap, (bitmap.width - side) / 2, (bitmap.height - side) / 2, side, side, 0, 0, 96, 96)
        return canvas.toDataURL("image/jpeg", 0.82)
    } finally {
        bitmap.close()
    }
}
