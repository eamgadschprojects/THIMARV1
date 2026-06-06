package com.example.thimarv1.ui.screens

import androidx.compose.animation.*
import androidx.compose.animation.core.animateFloatAsState
import androidx.compose.foundation.background
import androidx.compose.foundation.border
import androidx.compose.foundation.clickable
import androidx.compose.foundation.layout.*
import androidx.compose.foundation.rememberScrollState
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.foundation.verticalScroll
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.filled.*
import androidx.compose.material3.*
import androidx.compose.runtime.*
import androidx.compose.runtime.collectAsState
import androidx.compose.runtime.getValue
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.rotate
import androidx.compose.ui.geometry.Offset
import androidx.compose.ui.geometry.Size
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.graphics.StrokeCap
import androidx.compose.ui.graphics.drawscope.Stroke
import androidx.compose.ui.text.font.FontFamily
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.unit.dp
import androidx.compose.ui.unit.sp
import androidx.lifecycle.viewmodel.compose.viewModel
import com.example.thimarv1.data.*
import com.example.thimarv1.ui.components.*
import com.example.thimarv1.ui.theme.*

@Composable
fun ThresholdsScreen(vm: SensorViewModel = viewModel()) {
    val r by vm.readings.collectAsState()
    var openCard by remember { mutableStateOf("Thai Chili") }

    Column(modifier = Modifier.fillMaxSize()) {
        ScreenHeader(title = "Plant Thresholds", subtitle = "Target bands per crop")

        Column(
            modifier = Modifier
                .fillMaxSize()
                .verticalScroll(rememberScrollState())
                .padding(horizontal = 20.dp, vertical = 4.dp)
                .padding(bottom = 24.dp),
            verticalArrangement = Arrangement.spacedBy(12.dp),
        ) {
            AppData.thresholds.forEach { p ->
                ThresholdCard(
                    plant    = p,
                    isOpen   = openCard == p.name,
                    onToggle = { openCard = if (openCard == p.name) "" else p.name },
                    livePh   = r.ph,
                    liveTds  = r.tds,
                )
            }
        }
    }
}

@Composable
private fun ThresholdCard(
    plant: PlantThreshold,
    isOpen: Boolean,
    onToggle: () -> Unit,
    livePh: Double? = null,
    liveTds: Double? = null,
) {
    val borderColor = if (plant.growing) GreenColor.copy(alpha = 0.35f) else BorderColor
    val chevronRot by animateFloatAsState(if (isOpen) 180f else 0f, label = "chev")

    Column(
        modifier = Modifier
            .fillMaxWidth()
            .background(SurfaceColor, RoundedCornerShape(16.dp))
            .border(1.dp, borderColor, RoundedCornerShape(16.dp))
    ) {
        // Header row (always visible)
        Row(
            modifier = Modifier
                .fillMaxWidth()
                .clickable(onClick = onToggle)
                .padding(16.dp),
            verticalAlignment = Alignment.CenterVertically,
            horizontalArrangement = Arrangement.spacedBy(12.dp),
        ) {
            Box(
                modifier = Modifier
                    .size(42.dp)
                    .background(BgColor, RoundedCornerShape(12.dp)),
                contentAlignment = Alignment.Center,
            ) {
                Text(plant.emoji, fontSize = 22.sp)
            }
            Column(modifier = Modifier.weight(1f)) {
                Row(verticalAlignment = Alignment.CenterVertically, horizontalArrangement = Arrangement.spacedBy(8.dp)) {
                    Text(plant.name, color = TextColor, fontSize = 15.sp, fontWeight = FontWeight.Bold)
                    if (plant.growing) {
                        AppPill("Growing", MetricStatus.GREEN, solid = true)
                    }
                }
                if (!isOpen) {
                    Spacer(Modifier.height(7.dp))
                    Row(horizontalArrangement = Arrangement.spacedBy(8.dp)) {
                        PhTdsPill("pH ${plant.phMin}–${plant.phMax}")
                        PhTdsPill("TDS ${plant.tdsMin}–${plant.tdsMax}")
                    }
                }
            }
            Icon(Icons.Filled.KeyboardArrowDown, contentDescription = null,
                tint = Text2Color, modifier = Modifier.size(20.dp).rotate(chevronRot))
        }

        // Expanded content
        AnimatedVisibility(
            visible = isOpen,
            enter   = expandVertically() + fadeIn(),
            exit    = shrinkVertically() + fadeOut(),
        ) {
            Column(modifier = Modifier.padding(start = 16.dp, end = 16.dp, bottom = 16.dp)) {
                // Mini stats row
                Row(modifier = Modifier.fillMaxWidth(), horizontalArrangement = Arrangement.spacedBy(6.dp)) {
                    MiniStat("pH MIN",  plant.phMin.toString(),  Modifier.weight(1f))
                    MiniStat("pH MAX",  plant.phMax.toString(),  Modifier.weight(1f))
                    MiniStat("TDS MIN", plant.tdsMin.toString(), Modifier.weight(1f))
                    MiniStat("TDS MAX", plant.tdsMax.toString(), Modifier.weight(1f))
                    MiniStat("EC",      plant.ec,               Modifier.weight(1f))
                }

                // Range bars using live Firebase readings
                livePh?.let { ph ->
                    Spacer(Modifier.height(14.dp))
                    RangeBar(min = plant.phMin, max = plant.phMax, current = ph, unit = "pH")
                }
                liveTds?.let { tds ->
                    Spacer(Modifier.height(12.dp))
                    RangeBar(
                        min     = plant.tdsMin.toDouble(),
                        max     = plant.tdsMax.toDouble(),
                        current = tds,
                        unit    = "ppm",
                    )
                }

                // Tip
                Spacer(Modifier.height(14.dp))
                Row(horizontalArrangement = Arrangement.spacedBy(8.dp)) {
                    Icon(Icons.Filled.AutoAwesome, contentDescription = null,
                        tint = GreenColor, modifier = Modifier.size(15.dp).padding(top = 2.dp))
                    Text(plant.tip, color = Text2Color, fontSize = 13.sp, lineHeight = 18.sp)
                }
            }
        }
    }
}

@Composable
private fun PhTdsPill(text: String) {
    Box(
        modifier = Modifier
            .background(BgColor, RoundedCornerShape(20.dp))
            .padding(horizontal = 9.dp, vertical = 3.dp),
    ) {
        Text(text, color = Text2Color, fontSize = 11.sp, fontFamily = FontFamily.Monospace)
    }
}

@Composable
private fun MiniStat(label: String, value: String, modifier: Modifier = Modifier) {
    Column(
        modifier = modifier
            .background(BgColor, RoundedCornerShape(8.dp))
            .padding(horizontal = 6.dp, vertical = 8.dp),
        horizontalAlignment = Alignment.CenterHorizontally,
    ) {
        Text(label, color = Text3Color, fontSize = 10.sp, fontWeight = FontWeight.SemiBold,
            letterSpacing = 0.4.sp)
        Spacer(Modifier.height(3.dp))
        Text(value, color = TextColor, fontSize = 13.sp, fontWeight = FontWeight.Bold,
            fontFamily = FontFamily.Monospace)
    }
}

@Composable
private fun RangeBar(min: Double, max: Double, current: Double, unit: String) {
    val span  = max - min
    val lo    = min - span * 0.45
    val hi    = max + span * 0.45
    val pos   = ((current - lo) / (hi - lo)).coerceIn(0.0, 1.0).toFloat()
    val bandL = ((min - lo) / (hi - lo)).toFloat()
    val bandW = ((max - min) / (hi - lo)).toFloat()
    val inRange = current in min..max

    Column {
        Row(modifier = Modifier.fillMaxWidth(), horizontalArrangement = Arrangement.SpaceBetween) {
            Text("Live reading", color = Text3Color, fontSize = 11.sp, fontFamily = FontFamily.Monospace)
            Text("$current $unit",
                color      = if (inRange) GreenColor else AmberColor,
                fontSize   = 11.sp,
                fontWeight = FontWeight.SemiBold,
                fontFamily = FontFamily.Monospace,
            )
        }
        Spacer(Modifier.height(6.dp))
        BoxWithConstraints(modifier = Modifier.fillMaxWidth().height(14.dp)) {
            val totalW = maxWidth
            androidx.compose.foundation.Canvas(modifier = Modifier.fillMaxSize()) {
                // Track
                drawRoundRect(BgColor.copy(alpha = .0f), cornerRadius = androidx.compose.ui.geometry.CornerRadius(4f))
                drawRect(color = BgColor, size = this.size)

                // Safe band
                val bandLeft = bandL * size.width
                drawRoundRect(
                    color         = Green16,
                    topLeft       = Offset(bandLeft, 0f),
                    size          = Size(bandW * size.width, size.height),
                    cornerRadius  = androidx.compose.ui.geometry.CornerRadius(4f),
                )

                // Thumb
                val thumbX = pos * size.width
                drawCircle(
                    color  = if (inRange) GreenColor else AmberColor,
                    radius = 7.dp.toPx(),
                    center = Offset(thumbX, size.height / 2),
                )
            }
        }
    }
}
