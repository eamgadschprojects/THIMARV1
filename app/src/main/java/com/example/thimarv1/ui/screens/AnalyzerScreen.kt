package com.example.thimarv1.ui.screens

import androidx.compose.foundation.background
import androidx.compose.foundation.border
import androidx.compose.foundation.clickable
import androidx.compose.foundation.horizontalScroll
import androidx.compose.foundation.layout.*
import androidx.compose.foundation.rememberScrollState
import androidx.compose.foundation.shape.CircleShape
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.foundation.verticalScroll
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.filled.*
import androidx.compose.material3.*
import androidx.compose.runtime.*
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.text.font.FontFamily
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.text.style.TextAlign
import androidx.compose.ui.unit.dp
import androidx.compose.ui.unit.sp
import com.example.thimarv1.data.*
import com.example.thimarv1.ui.components.*
import com.example.thimarv1.ui.theme.*

@Composable
fun AnalyzerScreen() {
    var filter by remember { mutableStateOf("All") }
    val opts   = listOf("All", "pH", "TDS", "Water Level")
    val events = if (filter == "All") AppData.events else AppData.events.filter { it.type == filter }

    Column(modifier = Modifier.fillMaxSize()) {
        ScreenHeader(title = "Event Log")

        Column(
            modifier = Modifier
                .fillMaxSize()
                .verticalScroll(rememberScrollState())
                .padding(bottom = 24.dp),
        ) {
            // Filter bar
            Row(
                modifier = Modifier
                    .fillMaxWidth()
                    .horizontalScroll(rememberScrollState())
                    .padding(horizontal = 20.dp),
                horizontalArrangement = Arrangement.spacedBy(8.dp),
            ) {
                opts.forEach { opt ->
                    FilterChip(opt, opt == filter) { filter = opt }
                }
            }

            Spacer(Modifier.height(18.dp))

            if (events.isEmpty()) {
                EmptyEvents()
            } else {
                Column(
                    modifier = Modifier.padding(horizontal = 20.dp),
                    verticalArrangement = Arrangement.spacedBy(12.dp),
                ) {
                    events.forEach { ev -> EventCard(ev) }
                }
            }
        }
    }
}

@Composable
private fun FilterChip(text: String, active: Boolean, onClick: () -> Unit) {
    Box(
        modifier = Modifier
            .background(if (active) GreenColor else Color.Transparent, RoundedCornerShape(20.dp))
            .border(1.dp, if (active) GreenColor else BorderColor, RoundedCornerShape(20.dp))
            .clickable(onClick = onClick)
            .padding(horizontal = 15.dp, vertical = 7.dp),
    ) {
        Text(text,
            color      = if (active) DarkLeafGreen else Text2Color,
            fontSize   = 13.sp,
            fontWeight = FontWeight.SemiBold,
        )
    }
}

@Composable
private fun EventCard(ev: EventItem) {
    val borderLeft = if (ev.resolved) GreenColor else RedColor
    Box(
        modifier = Modifier
            .fillMaxWidth()
            .background(SurfaceColor, RoundedCornerShape(12.dp))
            .border(1.dp, BorderColor, RoundedCornerShape(12.dp))
    ) {
        // Colored left border accent
        Box(
            modifier = Modifier
                .fillMaxHeight()
                .width(3.dp)
                .background(borderLeft, RoundedCornerShape(topStart = 12.dp, bottomStart = 12.dp))
        )
        Column(modifier = Modifier.padding(start = 16.dp, end = 16.dp, top = 16.dp, bottom = 16.dp)) {
            Row(
                modifier = Modifier.fillMaxWidth(),
                horizontalArrangement = Arrangement.SpaceBetween,
                verticalAlignment = Alignment.CenterVertically,
            ) {
                AppPill(ev.type, if (ev.resolved) MetricStatus.GREEN else MetricStatus.RED)
                Text(
                    ev.date,
                    color      = Text3Color,
                    fontSize   = 11.sp,
                    fontFamily = FontFamily.Monospace,
                )
            }
            Spacer(Modifier.height(12.dp))
            EventRow(MetricStatus.RED,   "Event",  ev.event)
            Spacer(Modifier.height(9.dp))
            EventRow(MetricStatus.AMBER, "Cause",  ev.cause)
            Spacer(Modifier.height(9.dp))
            EventRow(MetricStatus.GREEN, "Action", ev.action)
        }
    }
}

@Composable
private fun EventRow(status: MetricStatus, label: String, text: String) {
    Row(
        horizontalArrangement = Arrangement.spacedBy(10.dp),
        verticalAlignment = Alignment.Top,
    ) {
        Box(modifier = Modifier.padding(top = 5.dp)) {
            StatusDot(status)
        }
        Column {
            Row {
                Text(label.uppercase(), color = Text2Color, fontSize = 11.sp,
                    fontWeight = FontWeight.Bold, letterSpacing = 0.66.sp)
                Text("  ", fontSize = 11.sp)
            }
            Text(text, color = TextColor, fontSize = 13.sp, lineHeight = 18.sp)
        }
    }
}

@Composable
private fun EmptyEvents() {
    Column(
        modifier = Modifier
            .fillMaxWidth()
            .padding(vertical = 60.dp, horizontal = 20.dp),
        horizontalAlignment = Alignment.CenterHorizontally,
        verticalArrangement = Arrangement.spacedBy(14.dp),
    ) {
        Box(
            modifier = Modifier
                .size(76.dp)
                .background(SurfaceColor, CircleShape)
                .border(1.dp, BorderColor, CircleShape),
            contentAlignment = Alignment.Center,
        ) {
            Icon(Icons.Filled.Description, contentDescription = null,
                tint = Text3Color, modifier = Modifier.size(32.dp))
        }
        Text("No events recorded yet", color = Text2Color, fontSize = 15.sp, fontWeight = FontWeight.SemiBold)
        Text(
            "Your system is running clean. Auto-corrections will appear here.",
            color = Text3Color, fontSize = 13.sp, textAlign = TextAlign.Center,
            lineHeight = 18.sp, modifier = Modifier.widthIn(max = 220.dp),
        )
    }
}
