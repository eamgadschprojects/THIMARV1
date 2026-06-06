package com.example.thimarv1.ui.screens

import androidx.compose.foundation.background
import androidx.compose.foundation.border
import androidx.compose.foundation.layout.*
import androidx.compose.foundation.rememberScrollState
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.foundation.verticalScroll
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.filled.*
import androidx.compose.material3.*
import androidx.compose.runtime.*
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.graphics.vector.ImageVector
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.text.style.TextAlign
import androidx.compose.ui.unit.dp
import androidx.compose.ui.unit.sp
import androidx.lifecycle.viewmodel.compose.viewModel
import com.example.thimarv1.data.*
import com.example.thimarv1.ui.components.*
import com.example.thimarv1.ui.theme.*

@Composable
fun DashboardScreen(selectedPlant: String = "", vm: SensorViewModel = viewModel()) {
    val r by vm.readings.collectAsState()
    val data = AppData
    val isLive = r.ph != null
    val plant = data.thresholds.find { it.name == selectedPlant }
    var showNotifications by remember { mutableStateOf(false) }
    val alertCount = buildAlerts(r, plant).size

    if (showNotifications) {
        NotificationsSheet(
            readings  = r,
            plant     = plant,
            onDismiss = { showNotifications = false },
        )
    }

    Column(modifier = Modifier.fillMaxSize()) {
        ScreenHeader(
            eyebrow = "${data.greeting} 👋",
            title   = data.userName,
            action  = {
                Row(
                    verticalAlignment = Alignment.CenterVertically,
                    horizontalArrangement = Arrangement.spacedBy(10.dp),
                ) {
                    val lastTime = vm.lastReadingTime
                    if (lastTime != null) {
                        Column(horizontalAlignment = Alignment.End) {
                            Text("Last reading", color = Text3Color, fontSize = 10.sp,
                                fontWeight = FontWeight.Medium)
                            Text(lastTime, color = Text2Color, fontSize = 11.sp,
                                fontWeight = FontWeight.SemiBold)
                        }
                    }
                    AppIconButton(
                        Icons.Filled.Notifications,
                        onClick = { showNotifications = true },
                        badge   = alertCount > 0,
                    )
                }
            },
        )

        Column(
            modifier = Modifier
                .fillMaxSize()
                .verticalScroll(rememberScrollState())
                .padding(horizontal = 20.dp)
                .padding(bottom = 24.dp),
            verticalArrangement = Arrangement.spacedBy(0.dp),
        ) {
            // Selected plant badge
            if (plant != null) {
                Row(
                    modifier = Modifier
                        .background(GreenColor.copy(alpha = 0.10f), RoundedCornerShape(20.dp))
                        .border(1.dp, GreenColor.copy(alpha = 0.3f), RoundedCornerShape(20.dp))
                        .padding(horizontal = 14.dp, vertical = 7.dp),
                    verticalAlignment = Alignment.CenterVertically,
                    horizontalArrangement = Arrangement.spacedBy(6.dp),
                ) {
                    Text(plant.emoji, fontSize = 14.sp)
                    Text(plant.name, color = GreenColor, fontSize = 13.sp, fontWeight = FontWeight.SemiBold)
                }
            }

            Spacer(Modifier.height(24.dp))

            // pH and TDS
            Row(modifier = Modifier.fillMaxWidth(), horizontalArrangement = Arrangement.spacedBy(12.dp)) {
                MetricCard(
                    label  = "pH Level",
                    value  = r.ph?.let { "%.2f".format(it) } ?: "—",
                    unit   = "pH",
                    icon   = Icons.Filled.Eco,
                    status = r.ph?.let { phStatus(it) } ?: MetricStatus.BLUE,
                    modifier = Modifier.weight(1f),
                )
                MetricCard(
                    label  = "TDS / PPM",
                    value  = r.tds?.let { "%.0f".format(it) } ?: "—",
                    unit   = "ppm",
                    icon   = Icons.Filled.BarChart,
                    status = MetricStatus.GREEN,
                    modifier = Modifier.weight(1f),
                )
            }

            Spacer(Modifier.height(12.dp))

            // Temperature and Water
            Row(modifier = Modifier.fillMaxWidth(), horizontalArrangement = Arrangement.spacedBy(12.dp)) {
                MetricCard(
                    label  = "Temperature",
                    value  = r.temperature?.let { "%.1f".format(it) } ?: "—",
                    unit   = "°C",
                    icon   = Icons.Filled.Thermostat,
                    status = r.temperature?.let { tempStatus(it) } ?: MetricStatus.BLUE,
                    modifier = Modifier.weight(1f),
                )
                WaterCard(
                    present  = r.waterPresent,
                    modifier = Modifier.weight(1f),
                )
            }

            Spacer(Modifier.height(24.dp))

            SectionLabel("Dosing Pumps & Fan")
            Spacer(Modifier.height(12.dp))

            // Relay cards — 3 per row (offline: wiring issue)
            val relays = listOf(
                Triple("Pump 1", Icons.Filled.Opacity, null as Boolean?),
                Triple("Pump 2", Icons.Filled.Opacity, null as Boolean?),
                Triple("Pump 3", Icons.Filled.Opacity, null as Boolean?),
                Triple("Pump 4", Icons.Filled.Opacity, null as Boolean?),
                Triple("Fan",    Icons.Filled.Air,     null as Boolean?),
            )
            relays.chunked(3).forEach { row ->
                Row(
                    modifier = Modifier.fillMaxWidth().padding(bottom = 12.dp),
                    horizontalArrangement = Arrangement.spacedBy(12.dp),
                ) {
                    row.forEach { (name, icon, state) ->
                        RelayCard(name = name, icon = icon, on = state, modifier = Modifier.weight(1f))
                    }
                    if (row.size < 3) repeat(3 - row.size) { Spacer(Modifier.weight(1f)) }
                }
            }

            Spacer(Modifier.height(6.dp))
            Text(
                if (isLive) "Live · updates automatically" else "Connecting to sensors…",
                color     = if (isLive) GreenColor else Text3Color,
                fontSize  = 11.sp,
                modifier  = Modifier.fillMaxWidth(),
                textAlign = TextAlign.Center,
            )
        }
    }
}

// ── Status helpers ────────────────────────────────────────────

private fun phStatus(ph: Double): MetricStatus = when {
    ph < 5.0 || ph > 7.0 -> MetricStatus.RED
    ph < 5.5 || ph > 6.5 -> MetricStatus.AMBER
    else                  -> MetricStatus.GREEN
}

private fun tempStatus(t: Double): MetricStatus = when {
    t < 15.0 || t > 30.0 -> MetricStatus.RED
    t < 18.0 || t > 28.0 -> MetricStatus.AMBER
    else                  -> MetricStatus.GREEN
}

// ── Composables ───────────────────────────────────────────────


@Composable
private fun MetricCard(
    label: String,
    value: String,
    unit: String,
    icon: ImageVector,
    status: MetricStatus,
    modifier: Modifier = Modifier,
) {
    val color  = statusColor(status)
    val bgTone = statusBg(status)
    AppCard(modifier = modifier, accentColor = if (status == MetricStatus.GREEN) GreenColor else null) {
        Row(
            modifier = Modifier.fillMaxWidth(),
            horizontalArrangement = Arrangement.SpaceBetween,
            verticalAlignment = Alignment.Top,
        ) {
            Box(
                modifier = Modifier
                    .size(34.dp)
                    .background(bgTone, RoundedCornerShape(10.dp)),
                contentAlignment = Alignment.Center,
            ) {
                Icon(icon, contentDescription = null, tint = color, modifier = Modifier.size(19.dp))
            }
            StatusDot(status)
        }
        Spacer(Modifier.height(12.dp))
        Column(
            modifier = Modifier.fillMaxWidth(),
            horizontalAlignment = Alignment.CenterHorizontally,
        ) {
            Text(value, color = TextColor, fontSize = 28.sp, fontWeight = FontWeight.Bold,
                letterSpacing = (-0.56).sp)
            Text(unit, color = Text2Color, fontSize = 11.sp, fontWeight = FontWeight.Medium)
        }
        Spacer(Modifier.height(4.dp))
        Text(label, color = Text2Color, fontSize = 13.sp, fontWeight = FontWeight.Medium,
            modifier = Modifier.fillMaxWidth(), textAlign = TextAlign.Center)
    }
}

@Composable
private fun WaterCard(present: Boolean?, modifier: Modifier = Modifier) {
    val status = when (present) {
        true  -> MetricStatus.GREEN
        false -> MetricStatus.RED
        null  -> MetricStatus.BLUE
    }
    val color  = statusColor(status)
    val bgTone = statusBg(status)
    AppCard(modifier = modifier, accentColor = color) {
        Row(
            modifier = Modifier.fillMaxWidth(),
            horizontalArrangement = Arrangement.SpaceBetween,
            verticalAlignment = Alignment.Top,
        ) {
            Box(
                modifier = Modifier
                    .size(34.dp)
                    .background(bgTone, RoundedCornerShape(10.dp)),
                contentAlignment = Alignment.Center,
            ) {
                Icon(Icons.Filled.Water, contentDescription = null, tint = color, modifier = Modifier.size(19.dp))
            }
            StatusDot(status)
        }
        Spacer(Modifier.height(12.dp))
        Column(
            modifier = Modifier.fillMaxWidth(),
            horizontalAlignment = Alignment.CenterHorizontally,
        ) {
            Text(
                when (present) {
                    true  -> "OK"
                    false -> "EMPTY"
                    null  -> "—"
                },
                color      = color,
                fontSize   = 28.sp,
                fontWeight = FontWeight.Bold,
            )
            Text("presence", color = Text2Color, fontSize = 11.sp, fontWeight = FontWeight.Medium)
        }
        Spacer(Modifier.height(4.dp))
        Text("Water Level", color = Text2Color, fontSize = 13.sp, fontWeight = FontWeight.Medium,
            modifier = Modifier.fillMaxWidth(), textAlign = TextAlign.Center)
    }
}

@Composable
private fun RelayCard(name: String, icon: ImageVector, on: Boolean?, modifier: Modifier = Modifier) {
    val status = when (on) {
        true  -> MetricStatus.GREEN
        false -> MetricStatus.RED
        null  -> MetricStatus.AMBER
    }
    val color = statusColor(status)
    AppCard(modifier = modifier) {
        Row(
            modifier = Modifier.fillMaxWidth(),
            horizontalArrangement = Arrangement.SpaceBetween,
        ) {
            Icon(icon, contentDescription = null, tint = color, modifier = Modifier.size(18.dp))
            StatusDot(status)
        }
        Spacer(Modifier.height(8.dp))
        Text(name, color = TextColor, fontSize = 12.sp, fontWeight = FontWeight.Bold, maxLines = 1)
        Spacer(Modifier.height(4.dp))
        Text(
            when (on) { true -> "ON"; false -> "OFF"; null -> "Offline" },
            color      = color,
            fontSize   = 11.sp,
            fontWeight = FontWeight.SemiBold,
        )
    }
}
