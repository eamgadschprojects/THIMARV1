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
import androidx.compose.runtime.Composable
import androidx.compose.runtime.collectAsState
import androidx.compose.runtime.getValue
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.text.style.TextOverflow
import androidx.compose.ui.unit.dp
import androidx.compose.ui.unit.sp
import androidx.lifecycle.viewmodel.compose.viewModel
import com.example.thimarv1.data.*
import com.example.thimarv1.ui.components.*
import com.example.thimarv1.ui.theme.*

@Composable
fun SensorsScreen(vm: SensorViewModel = viewModel()) {
    val r by vm.readings.collectAsState()

    // Merge live readings into the static sensor definitions
    val liveSensors = AppData.sensors.map { s ->
        when (s.id) {
            "ph"    -> r.ph?.let          { s.copy(reading = "%.2f".format(it),  state = "online") } ?: s
            "tds"   -> r.tds?.let         { s.copy(reading = "%.0f".format(it),  state = "online") } ?: s
            "float" -> r.waterPresent?.let {
                s.copy(
                    reading = if (it) "OK" else "EMPTY",
                    unit    = "",
                    state   = "online",
                    tone    = if (it) MetricStatus.GREEN else MetricStatus.RED,
                )
            } ?: s
            else    -> s
        }
    }

    // Add temperature as an extra card (not in static list)
    val connectedCount = liveSensors.count { it.state == "online" } +
        if (r.temperature != null) 1 else 0

    Column(modifier = Modifier.fillMaxSize()) {
        ScreenHeader(
            title    = "Sensor Status",
            subtitle = "$connectedCount connected",
        )

        Column(
            modifier = Modifier
                .fillMaxSize()
                .verticalScroll(rememberScrollState())
                .padding(horizontal = 20.dp, vertical = 4.dp)
                .padding(bottom = 24.dp),
            verticalArrangement = Arrangement.spacedBy(12.dp),
        ) {
            // Temperature sensor card (from Firebase only)
            TempSensorCard(temp = r.temperature)

            // pH, TDS, Float cards with live readings
            liveSensors.forEach { s -> SensorCard(s) }
        }
    }
}

@Composable
private fun TempSensorCard(temp: Double?) {
    val status = when {
        temp == null          -> MetricStatus.BLUE
        temp < 15 || temp > 30 -> MetricStatus.RED
        temp < 18 || temp > 28 -> MetricStatus.AMBER
        else                  -> MetricStatus.GREEN
    }
    val color = statusColor(status)
    val bg    = statusBg(status)
    val shape = RoundedCornerShape(16.dp)

    Column(
        modifier = Modifier
            .fillMaxWidth()
            .background(SurfaceColor, shape)
            .border(1.dp, BorderColor, shape)
    ) {
        Column(modifier = Modifier.padding(16.dp)) {
            Row(
                modifier = Modifier.fillMaxWidth(),
                verticalAlignment = Alignment.Top,
                horizontalArrangement = Arrangement.spacedBy(12.dp),
            ) {
                Box(
                    modifier = Modifier
                        .size(46.dp)
                        .background(bg, RoundedCornerShape(13.dp)),
                    contentAlignment = Alignment.Center,
                ) {
                    Icon(Icons.Filled.Thermostat, contentDescription = null,
                        tint = color, modifier = Modifier.size(24.dp))
                }
                Column(modifier = Modifier.weight(1f)) {
                    Text("Temperature Sensor", color = TextColor, fontSize = 15.sp,
                        fontWeight = FontWeight.Bold, maxLines = 1, overflow = TextOverflow.Ellipsis)
                    Text("DS18B20 / NTC", color = Text2Color, fontSize = 11.sp)
                }
                Box(modifier = Modifier.padding(top = 4.dp)) {
                    SignalBars(if (temp != null) 3 else 0, status)
                }
            }

            Spacer(Modifier.height(12.dp))

            Row(
                modifier = Modifier.fillMaxWidth(),
                horizontalArrangement = Arrangement.SpaceBetween,
                verticalAlignment = Alignment.Bottom,
            ) {
                Row(verticalAlignment = Alignment.Bottom, horizontalArrangement = Arrangement.spacedBy(5.dp)) {
                    Text(
                        temp?.let { "%.1f".format(it) } ?: "—",
                        color = TextColor, fontSize = 28.sp, fontWeight = FontWeight.Bold,
                        letterSpacing = (-0.56).sp,
                    )
                    if (temp != null) Text("°C", color = Text2Color, fontSize = 13.sp,
                        modifier = Modifier.padding(bottom = 3.dp))
                }
                StatusPill(if (temp != null) "online" else "offline")
            }
        }

        Row(
            modifier = Modifier
                .fillMaxWidth()
                .background(BgColor.copy(alpha = 0.6f),
                    RoundedCornerShape(bottomStart = 16.dp, bottomEnd = 16.dp))
                .border(1.dp, BorderColor,
                    RoundedCornerShape(bottomStart = 16.dp, bottomEnd = 16.dp))
                .padding(horizontal = 16.dp, vertical = 10.dp),
            horizontalArrangement = Arrangement.SpaceBetween,
            verticalAlignment = Alignment.CenterVertically,
        ) {
            Row(horizontalArrangement = Arrangement.spacedBy(4.dp)) {
                Text("Ideal range:", color = Text3Color, fontSize = 11.sp)
                Text("18–28 °C", color = Text2Color, fontSize = 11.sp, fontWeight = FontWeight.SemiBold)
            }
        }
    }
}

@Composable
private fun SensorCard(s: SensorItem) {
    val color = statusColor(s.tone)
    val bg    = statusBg(s.tone)
    val shape = RoundedCornerShape(16.dp)
    val signalStatus = when (s.state) {
        "offline" -> MetricStatus.RED
        "calib"   -> MetricStatus.AMBER
        else      -> MetricStatus.GREEN
    }

    Column(
        modifier = Modifier
            .fillMaxWidth()
            .background(SurfaceColor, shape)
            .border(1.dp, BorderColor, shape)
    ) {
        Column(modifier = Modifier.padding(16.dp)) {
            Row(
                modifier = Modifier.fillMaxWidth(),
                verticalAlignment = Alignment.Top,
                horizontalArrangement = Arrangement.spacedBy(12.dp),
            ) {
                Box(
                    modifier = Modifier
                        .size(46.dp)
                        .background(bg, RoundedCornerShape(13.dp)),
                    contentAlignment = Alignment.Center,
                ) {
                    val icon = when (s.id) {
                        "ph"    -> Icons.Filled.Eco
                        "tds"   -> Icons.Filled.BarChart
                        "float" -> Icons.Filled.Sensors
                        else    -> Icons.Filled.Sensors
                    }
                    Icon(icon, contentDescription = null, tint = color, modifier = Modifier.size(24.dp))
                }
                Column(modifier = Modifier.weight(1f)) {
                    Text(s.name, color = TextColor, fontSize = 15.sp, fontWeight = FontWeight.Bold,
                        maxLines = 1, overflow = TextOverflow.Ellipsis)
                    Text(s.model, color = Text2Color, fontSize = 11.sp, maxLines = 1,
                        overflow = TextOverflow.Ellipsis)
                }
                Box(modifier = Modifier.padding(top = 4.dp)) {
                    SignalBars(s.signal, signalStatus)
                }
            }

            Spacer(Modifier.height(12.dp))

            Row(
                modifier = Modifier.fillMaxWidth(),
                horizontalArrangement = Arrangement.SpaceBetween,
                verticalAlignment = Alignment.Bottom,
            ) {
                Row(verticalAlignment = Alignment.Bottom, horizontalArrangement = Arrangement.spacedBy(5.dp)) {
                    Text(s.reading, color = TextColor, fontSize = 28.sp, fontWeight = FontWeight.Bold,
                        letterSpacing = (-0.56).sp)
                    if (s.unit.isNotEmpty()) Text(s.unit, color = Text2Color, fontSize = 13.sp,
                        modifier = Modifier.padding(bottom = 3.dp))
                }
                StatusPill(s.state)
            }
        }

    }
}
