package com.example.wallet.core

import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.automirrored.rounded.ReceiptLong
import androidx.compose.material.icons.automirrored.rounded.TrendingDown
import androidx.compose.material.icons.automirrored.rounded.TrendingUp
import androidx.compose.material.icons.rounded.AccountBalance
import androidx.compose.material.icons.rounded.AccountBalanceWallet
import androidx.compose.material.icons.rounded.AttachMoney
import androidx.compose.material.icons.rounded.BabyChangingStation
import androidx.compose.material.icons.rounded.Bolt
import androidx.compose.material.icons.rounded.Book
import androidx.compose.material.icons.rounded.Build
import androidx.compose.material.icons.rounded.Checkroom
import androidx.compose.material.icons.rounded.ChildCare
import androidx.compose.material.icons.rounded.Coffee
import androidx.compose.material.icons.rounded.CreditCard
import androidx.compose.material.icons.rounded.DirectionsBus
import androidx.compose.material.icons.rounded.DirectionsCar
import androidx.compose.material.icons.rounded.Favorite
import androidx.compose.material.icons.rounded.FitnessCenter
import androidx.compose.material.icons.rounded.Flight
import androidx.compose.material.icons.rounded.Handyman
import androidx.compose.material.icons.rounded.Home
import androidx.compose.material.icons.rounded.Hotel
import androidx.compose.material.icons.rounded.Laptop
import androidx.compose.material.icons.rounded.LocalGasStation
import androidx.compose.material.icons.rounded.LocalHospital
import androidx.compose.material.icons.rounded.LocalOffer
import androidx.compose.material.icons.rounded.Movie
import androidx.compose.material.icons.rounded.MusicNote
import androidx.compose.material.icons.rounded.Payments
import androidx.compose.material.icons.rounded.Pets
import androidx.compose.material.icons.rounded.PhoneAndroid
import androidx.compose.material.icons.rounded.Redeem
import androidx.compose.material.icons.rounded.Repeat
import androidx.compose.material.icons.rounded.Restaurant
import androidx.compose.material.icons.rounded.Savings
import androidx.compose.material.icons.rounded.School
import androidx.compose.material.icons.rounded.ShoppingBag
import androidx.compose.material.icons.rounded.ShoppingCart
import androidx.compose.material.icons.rounded.SportsEsports
import androidx.compose.material.icons.rounded.Star
import androidx.compose.material.icons.rounded.Store
import androidx.compose.material.icons.rounded.VolunteerActivism
import androidx.compose.material.icons.rounded.WaterDrop
import androidx.compose.material.icons.rounded.Wifi
import androidx.compose.material.icons.rounded.Work
import androidx.compose.ui.graphics.vector.ImageVector

data class CategoryIconOption(
    val name: String,
    val label: String,
    val icon: ImageVector,
)

object CategoryIcons {
    val options: List<CategoryIconOption> = listOf(
        CategoryIconOption("tag", "Mặc định", Icons.Rounded.LocalOffer),
        CategoryIconOption("utensils", "Ăn uống", Icons.Rounded.Restaurant),
        CategoryIconOption("coffee", "Cà phê", Icons.Rounded.Coffee),
        CategoryIconOption("shopping-bag", "Mua sắm", Icons.Rounded.ShoppingBag),
        CategoryIconOption("shopping-cart", "Siêu thị", Icons.Rounded.ShoppingCart),
        CategoryIconOption("car", "Ô tô", Icons.Rounded.DirectionsCar),
        CategoryIconOption("bus", "Di chuyển", Icons.Rounded.DirectionsBus),
        CategoryIconOption("fuel", "Xăng xe", Icons.Rounded.LocalGasStation),
        CategoryIconOption("home", "Nhà cửa", Icons.Rounded.Home),
        CategoryIconOption("zap", "Điện", Icons.Rounded.Bolt),
        CategoryIconOption("droplets", "Nước", Icons.Rounded.WaterDrop),
        CategoryIconOption("wifi", "Internet", Icons.Rounded.Wifi),
        CategoryIconOption("smartphone", "Điện thoại", Icons.Rounded.PhoneAndroid),
        CategoryIconOption("laptop", "Công nghệ", Icons.Rounded.Laptop),
        CategoryIconOption("heart-pulse", "Sức khỏe", Icons.Rounded.LocalHospital),
        CategoryIconOption("heart", "Yêu thích", Icons.Rounded.Favorite),
        CategoryIconOption("dumbbell", "Thể thao", Icons.Rounded.FitnessCenter),
        CategoryIconOption("graduation-cap", "Giáo dục", Icons.Rounded.School),
        CategoryIconOption("book", "Sách", Icons.Rounded.Book),
        CategoryIconOption("plane", "Du lịch", Icons.Rounded.Flight),
        CategoryIconOption("hotel", "Khách sạn", Icons.Rounded.Hotel),
        CategoryIconOption("film", "Phim ảnh", Icons.Rounded.Movie),
        CategoryIconOption("music", "Âm nhạc", Icons.Rounded.MusicNote),
        CategoryIconOption("gamepad-2", "Giải trí", Icons.Rounded.SportsEsports),
        CategoryIconOption("shirt", "Quần áo", Icons.Rounded.Checkroom),
        CategoryIconOption("gift", "Quà tặng", Icons.Rounded.Redeem),
        CategoryIconOption("baby", "Gia đình", Icons.Rounded.ChildCare),
        CategoryIconOption("dog", "Thú cưng", Icons.Rounded.Pets),
        CategoryIconOption("wrench", "Sửa chữa", Icons.Rounded.Handyman),
        CategoryIconOption("wallet", "Ví", Icons.Rounded.AccountBalanceWallet),
        CategoryIconOption("banknote", "Lương / Tiền mặt", Icons.Rounded.Payments),
        CategoryIconOption("landmark", "Ngân hàng", Icons.Rounded.AccountBalance),
        CategoryIconOption("piggy-bank", "Tiết kiệm", Icons.Rounded.Savings),
        CategoryIconOption("credit-card", "Thẻ", Icons.Rounded.CreditCard),
        CategoryIconOption("hand-coins", "Vay / Cho vay", Icons.Rounded.VolunteerActivism),
        CategoryIconOption("dollar-sign", "Thu nhập", Icons.Rounded.AttachMoney),
        CategoryIconOption("briefcase", "Công việc", Icons.Rounded.Work),
        CategoryIconOption("store", "Kinh doanh", Icons.Rounded.Store),
        CategoryIconOption("receipt", "Hóa đơn", Icons.AutoMirrored.Rounded.ReceiptLong),
        CategoryIconOption("trending-up", "Đầu tư / Lãi", Icons.AutoMirrored.Rounded.TrendingUp),
        CategoryIconOption("trending-down", "Chi phí", Icons.AutoMirrored.Rounded.TrendingDown),
        CategoryIconOption("repeat", "Định kỳ", Icons.Rounded.Repeat),
        CategoryIconOption("star", "Khác", Icons.Rounded.Star),
    )

    private val map = options.associateBy { it.name.lowercase() }

    fun resolve(iconName: String?): ImageVector {
        if (iconName.isNullOrBlank()) return Icons.Rounded.LocalOffer
        val key = iconName.lowercase().trim()
        map[key]?.let { return it.icon }
        // Heuristic fallback for Lucide icon names created on the web
        return when {
            key.contains("food") || key.contains("utensil") || key.contains("pizza") || key.contains("soup") -> Icons.Rounded.Restaurant
            key.contains("coffee") || key.contains("cup") || key.contains("beer") || key.contains("wine") -> Icons.Rounded.Coffee
            key.contains("car") || key.contains("bike") || key.contains("truck") -> Icons.Rounded.DirectionsCar
            key.contains("home") || key.contains("house") || key.contains("bed") -> Icons.Rounded.Home
            key.contains("shop") || key.contains("bag") || key.contains("cart") -> Icons.Rounded.ShoppingBag
            key.contains("bank") || key.contains("landmark") -> Icons.Rounded.AccountBalance
            key.contains("money") || key.contains("coin") || key.contains("cash") || key.contains("banknote") -> Icons.Rounded.Payments
            key.contains("heart") || key.contains("pill") || key.contains("hospital") || key.contains("stethoscope") -> Icons.Rounded.LocalHospital
            key.contains("plane") || key.contains("flight") || key.contains("luggage") -> Icons.Rounded.Flight
            key.contains("gift") -> Icons.Rounded.Redeem
            key.contains("book") || key.contains("grad") || key.contains("school") -> Icons.Rounded.School
            key.contains("game") || key.contains("gamepad") -> Icons.Rounded.SportsEsports
            key.contains("phone") -> Icons.Rounded.PhoneAndroid
            key.contains("laptop") || key.contains("monitor") || key.contains("pc") -> Icons.Rounded.Laptop
            key.contains("zap") || key.contains("bolt") -> Icons.Rounded.Bolt
            key.contains("water") || key.contains("drop") -> Icons.Rounded.WaterDrop
            key.contains("wifi") -> Icons.Rounded.Wifi
            key.contains("piggy") || key.contains("saving") -> Icons.Rounded.Savings
            key.contains("credit") || key.contains("card") -> Icons.Rounded.CreditCard
            key.contains("work") || key.contains("brief") -> Icons.Rounded.Work
            key.contains("shirt") || key.contains("cloth") -> Icons.Rounded.Checkroom
            key.contains("pet") || key.contains("dog") || key.contains("cat") -> Icons.Rounded.Pets
            key.contains("wrench") || key.contains("tool") -> Icons.Rounded.Build
            key.contains("baby") || key.contains("child") -> Icons.Rounded.BabyChangingStation
            else -> Icons.Rounded.LocalOffer
        }
    }
}
