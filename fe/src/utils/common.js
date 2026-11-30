export function formatMoney(value) {
    return new Intl.NumberFormat("vi-VN", {
        style: "decimal",
        maximumFractionDigits: 0,
    }).format(value || 0);
};

export function getCurrentLunarDate() {
    const today = new Date();
    const formatter = new Intl.DateTimeFormat("en-US-u-ca-chinese", {
        year: "numeric",
        month: "numeric",
        day: "numeric"
    });

    const formattedParts = formatter.format(today);
    console.log(`Current Lunar Date (Raw): ${formattedParts}`);

    return formattedParts;
}

export function getCurrentLocation() {
    if (!navigator.geolocation) {
        console.error("Geolocation is not supported by your browser");
        return;
    }

    navigator.geolocation.getCurrentPosition(
        (position) => {
            const latitude = position.coords.latitude;
            const longitude = position.coords.longitude;
            console.log(`Latitude: ${latitude}, Longitude: ${longitude}`);
        },
        (error) => {
            console.error(`Error getting location: ${error.message}`);
        }
    );
}