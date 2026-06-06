package com.example.thimarv1.ui.screens

import androidx.compose.foundation.background
import androidx.compose.foundation.border
import androidx.compose.foundation.layout.*
import androidx.compose.foundation.lazy.LazyColumn
import androidx.compose.foundation.lazy.items
import androidx.compose.foundation.shape.CircleShape
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.filled.*
import androidx.compose.material3.*
import androidx.compose.runtime.Composable
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.graphics.vector.ImageVector
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.unit.dp
import androidx.compose.ui.unit.sp
import com.example.thimarv1.data.MetricStatus
import com.example.thimarv1.data.PlantThreshold
import com.example.thimarv1.data.SensorReadings
import com.example.thimarv1.ui.components.statusBg
import com.example.thimarv1.ui.components.statusColor
import com.example.thimarv1.ui.theme.*

data class AlertItem(
    val icon: ImageVector,
    val title: String,
    val message: String,
    val severity: MetricStatus,
    val time: String,
)

fun buildAlerts(readings: SensorReadings, plant: PlantThreshold?): List<AlertItem> {
    val alerts = mutableListOf<AlertItem>()

    readings.waterPresent?.let {
        if (!it) alerts.add(AlertItem(
            Icons.Filled.Water, "Water Empty",
            "Reservoir float sensor reports empty. Refill required.",
            MetricStatus.RED, "Now",
        ))
    }

    readings.ph?.let { ph ->
        val min = plant?.phMin ?: 5.5
        val max = plant?.phMax ?: 6.5
        when {
            ph < min - 0.5 || ph > max + 0.5 -> alerts.add(AlertItem(
                Icons.Filled.Eco, "pH Critical",
                "pH ${"%.2f".format(ph)} is far outside the safe range ($min–$max).",
                MetricStatus.RED, "Now",
            ))
            ph < min || ph > max -> alerts.add(AlertItem(
                Icons.Filled.Eco, "pH Warning",
                "pH ${"%.2f".format(ph)} is outside the target range ($min–$max).",
                MetricStatus.AMBER, "Now",
            ))
        }
    }

    readings.tds?.let { tds ->
        val min = plant?.tdsMin ?: 500
        val max = plant?.tdsMax ?: 3000
        when {
            tds < min * 0.7 || tds > max * 1.3 -> alerts.add(AlertItem(
                Icons.Filled.BarChart, "TDS Critical",
                "TDS ${"%.0f".format(tds)} ppm is far outside the safe range ($min–$max ppm).",
                MetricStatus.RED, "Now",
            ))
            tds < min || tds > max -> alerts.add(AlertItem(
                Icons.Filled.BarChart, "TDS Warning",
                "TDS ${"%.0f".format(tds)} ppm is outside the target range ($min–$max ppm).",
                MetricStatus.AMBER, "Now",
            ))
        }
    }

    readings.temperature?.let { t ->
        when {
            t < 15.0 || t > 32.0 -> alerts.add(AlertItem(
                Icons.Filled.Thermostat, "Temperature Critical",
                "Temperature ${"%.1f".format(t)}°C is outside the safe range (15–32°C).",
                MetricStatus.RED, "Now",
            ))
            t < 18.0 || t > 28.0 -> alerts.add(AlertItem(
                Icons.Filled.Thermostat, "Temperature Warning",
                "Temperature ${"%.1f".format(t)}°C is outside the ideal range (18–28°C).",
                MetricStatus.AMBER, "Now",
            ))
        }
    }

    return alerts
}

@OptIn(ExperimentalMaterial3Api::class)
@Composable
fun NotificationsSheet(
    readings: SensorReadings,
    plant: PlantThreshold?,
    onDismiss: () -> Unit,
) {
    val alerts = buildAlerts(readings, plant)
    val sheetState = rememberModalBottomSheetState(skipPartiallyExpanded = true)

    ModalBottomSheet(
        onDismissRequest = onDismiss,
        sheetState       = sheetState,
        containerColor   = SurfaceColor,
        dragHandle = {
            Box(
                modifier = Modifier
                    .padding(top = 12.dp, bottom = 8.dp)
                    .width(40.dp)
                    .height(4.dp)
                    .background(BorderColor, RoundedCornerShape(2.dp))
            )
        },
    ) {
        Column(
            modifier = Modifier
                .fillMaxWidth()
                .padding(horizontal = 20.dp)
                .padding(bottom = 32.dp),
        ) {
            Row(
                modifier = Modifier.fillMaxWidth(),
                horizontalArrangement = Arrangement.SpaceBetween,
                verticalAlignment = Alignment.CenterVertically,
            ) {
                Text("Notifications", color = TextColor, fontSize = 18.sp, fontWeight = FontWeight.Bold)
                if (alerts.isNotEmpty()) {
                    Box(
                        modifier = Modifier
                            .background(Red12, RoundedCornerShape(12.dp))
                            .border(1.dp, RedColor.copy(alpha = 0.3f), RoundedCornerShape(12.dp))
                            .padding(horizontal = 10.dp, vertical = 4.dp)
                    ) {
                        Text(
                            "${alerts.size} active",
                            color = RedColor, fontSize = 11.sp, fontWeight = FontWeight.Bold,
                        )
                    }
                }
            }

            Spacer(Modifier.height(16.dp))

            if (alerts.isEmpty()) {
                Column(
                    modifier = Modifier
                        .fillMaxWidth()
                        .padding(vertical = 32.dp),
                    horizontalAlignment = Alignment.CenterHorizontally,
                    verticalArrangement = Arrangement.spacedBy(10.dp),
                ) {
                    Box(
                        modifier = Modifier
                            .size(56.dp)
                            .background(Green12, CircleShape),
                        contentAlignment = Alignment.Center,
                    ) {
                        Icon(Icons.Filled.CheckCircle, contentDescription = null,
                            tint = GreenColor, modifier = Modifier.size(28.dp))
                    }
                    Text("All systems normal", color = TextColor, fontSize = 15.sp, fontWeight = FontWeight.Bold)
                    Text("No active alerts right now.", color = Text2Color, fontSize = 13.sp)
                }
            } else {
                LazyColumn(verticalArrangement = Arrangement.spacedBy(10.dp)) {
                    items(alerts) { alert -> AlertCard(alert) }
                }
            }
        }
    }
}

@Composable
private fun AlertCard(alert: AlertItem) {
    val color = statusColor(alert.severity)
    val bg    = statusBg(alert.severity)
    Row(
        modifier = Modifier
            .fillMaxWidth()
            .background(SurfaceColor, RoundedCornerShape(14.dp))
            .border(1.dp, color.copy(alpha = 0.25f), RoundedCornerShape(14.dp))
            .padding(14.dp),
        horizontalArrangement = Arrangement.spacedBy(12.dp),
        verticalAlignment = Alignment.Top,
    ) {
        Box(
            modifier = Modifier
                .size(40.dp)
                .background(bg, RoundedCornerShape(12.dp)),
            contentAlignment = Alignment.Center,
        ) {
            Icon(alert.icon, contentDescription = null, tint = color, modifier = Modifier.size(20.dp))
        }
        Column(modifier = Modifier.weight(1f), verticalArrangement = Arrangement.spacedBy(3.dp)) {
            Row(
                modifier = Modifier.fillMaxWidth(),
                horizontalArrangement = Arrangement.SpaceBetween,
                verticalAlignment = Alignment.CenterVertically,
            ) {
                Text(alert.title, color = color, fontSize = 13.sp, fontWeight = FontWeight.Bold)
                Text(alert.time, color = Text3Color, fontSize = 11.sp)
            }
            Text(alert.message, color = Text2Color, fontSize = 12.sp, lineHeight = 17.sp)
        }
    }
}
