package com.example.thimarv1.data

enum class MetricStatus { GREEN, AMBER, RED, BLUE }
enum class AppPhase { ONBOARDING, PLANT_SELECTION, LOGIN, APP }
enum class AppTab { HOME, ANALYZER, THRESHOLDS, SENSORS, CHAT }

data class Metric(
    val value: String,
    val unit: String,
    val label: String,
    val status: MetricStatus,
)

data class Pump(
    val id: Int,
    val name: String,
    val role: String,
    val status: MetricStatus,
    val state: String,
)

data class SensorItem(
    val id: String,
    val name: String,
    val model: String,
    val reading: String,
    val unit: String,
    val state: String,      // "online" | "offline" | "calib"
    val signal: Int,        // 0-3
    val calib: String,
    val tone: MetricStatus,
)

data class EventItem(
    val id: Int,
    val type: String,
    val resolved: Boolean,
    val time: String,
    val date: String,
    val event: String,
    val cause: String,
    val action: String,
)

data class PlantThreshold(
    val name: String,
    val emoji: String,
    val growing: Boolean,
    val phMin: Double,
    val phMax: Double,
    val tdsMin: Int,
    val tdsMax: Int,
    val ec: String,
    val currentPh: Double? = null,
    val currentTds: Int? = null,
    val tip: String,
)

data class ChatMessage(
    val from: String,  // "bot" | "user"
    val text: String,
    val time: String,
)

object AppData {
    const val userName    = "Dashboard"
    const val greeting    = "Good morning"
    const val lastUpdated = "2 min ago"
    const val lastSync    = "9:28 AM"

    val plants = listOf("Thai Chili", "Lettuce", "Basil", "Tomato")

    val metricPh    = Metric("6.2",   "pH",         "pH Level",    MetricStatus.GREEN)
    val metricTds   = Metric("1,540", "ppm",         "TDS / PPM",   MetricStatus.GREEN)
    val metricWater = Metric("86",    "% capacity",  "Water Level", MetricStatus.AMBER)

    val pumps = listOf(
        Pump(1, "Pump 1", "pH Down",    MetricStatus.GREEN, "Idle"),
        Pump(2, "Pump 2", "Nutrient A", MetricStatus.GREEN, "Idle"),
        Pump(3, "Pump 3", "Top-up",     MetricStatus.AMBER, "Priming"),
    )

    val events = listOf(
        EventItem(1, "pH", false, "08:42", "Today",
            "pH rose to 6.81 — above Thai Chili ceiling (6.50).",
            "Nutrient mix drift after overnight dosing cycle.",
            "Pump 1 dispensed 4.0 ml pH-Down. Stabilised at 6.24."),
        EventItem(2, "TDS", false, "06:15", "Today",
            "TDS dropped to 1,180 ppm — below target band.",
            "Automatic water top-up diluted the reservoir.",
            "Pump 2 dosed 6.5 ml Nutrient A. Recovered to 1,540 ppm."),
        EventItem(3, "Water Level", true, "Yesterday", "22:50",
            "Reservoir float triggered low-level cutoff at 41%.",
            "Evaporation + 36h since last refill.",
            "Pump 3 refilled 1.2 L from supply tank. Now 86%."),
    )

    val thresholds = listOf(
        PlantThreshold("Thai Chili", "🌶️", true, 5.8, 6.2, 800, 1000, "1.6–2.0",
            currentPh = 6.2, currentTds = 1540,
            tip = "Keep TDS at 1000 ppm max during fruiting to prevent sensor errors."),
        PlantThreshold("Lettuce", "🥬", false, 5.5, 6.0, 560, 840, "0.8–1.2",
            tip = "Loves it cool and dilute — high TDS scorches tender leaf edges."),
        PlantThreshold("Basil", "🌿", false, 5.5, 6.5, 700, 1120, "1.0–1.6",
            tip = "Pinch flower spikes early to keep the leaf oils sweet."),
        PlantThreshold("Tomato", "🍅", false, 5.5, 6.5, 1400, 3500, "2.0–5.0",
            tip = "Ramp EC as trusses set — heavy feeders once fruiting begins."),
    )

    val sensors = listOf(
        SensorItem("ph",    "pH Sensor",     "DFRobot Gravity V2",       "6.2",   "pH",         "online", 3, "12 days ago", MetricStatus.GREEN),
        SensorItem("tds",   "TDS Sensor",    "Gravity Analog TDS",       "1,540", "ppm",         "online", 3, "8 days ago",  MetricStatus.BLUE),
        SensorItem("float", "Float Sensor",  "Reservoir Level Switch",   "—",     "",            "offline", 2, "Never",       MetricStatus.AMBER),
    )

    val initialChat = listOf(
        ChatMessage("bot",  "Hi! I'm ThimarBot 🌱 Ask me anything about your hydroponic system.", "9:24 AM"),
        ChatMessage("user", "Why did pH spike this morning?", "9:25 AM"),
        ChatMessage("bot",  "Your pH climbed to 6.81 around 08:42 — just above the 6.50 ceiling for Thai Chili. It usually drifts up overnight as plants take up nutrients. Pump 1 auto-dosed 4 ml of pH-Down and it settled back to 6.24. 👍", "9:25 AM"),
        ChatMessage("user", "Is my TDS okay for Thai Chili?", "9:26 AM"),
        ChatMessage("bot",  "Yes — you're at 1,540 ppm, comfortably inside the 1,400–1,750 ppm band. That maps to an EC of about 2.2. I'd hold here through flowering and only nudge it up if new growth looks pale.", "9:26 AM"),
    )

    const val cannedBotResponse = "Good question! Based on your live readings — pH 6.2 and TDS 1,540 ppm — your Thai Chili is sitting right in its sweet spot. I'll flag you the moment anything drifts. 🌱"
}
