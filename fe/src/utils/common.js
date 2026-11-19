function getCurrentLunarDate() {
    const today = new Date();

    // Use the native Intl API configured for the Chinese lunar calendar
    const formatter = new Intl.DateTimeFormat("en-US-u-ca-chinese", {
        year: "numeric",
        month: "numeric",
        day: "numeric"
    });

    const formattedParts = formatter.format(today);
    console.log(`Current Lunar Date (Raw): ${formattedParts}`);

    return formattedParts;
}

function getCurrentLocation() {
    if (!navigator.geolocation) {
        console.error("Geolocation is not supported by your browser");
        return;
    }

    navigator.geolocation.getCurrentPosition(
        (position) => {
            const latitude = position.coords.latitude;
            const longitude = position.coords.longitude;

            console.log(`Latitude: ${latitude}, Longitude: ${longitude}`);
            // You can now pass these coordinates to a reverse-geocoding API to get a city name
        },
        (error) => {
            console.error(`Error getting location: ${error.message}`);
        }
    );
}