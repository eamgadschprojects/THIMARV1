package com.example.thimarv1.ui.components

import androidx.compose.animation.animateColorAsState
import androidx.compose.foundation.background
import androidx.compose.foundation.border
import androidx.compose.foundation.clickable
import androidx.compose.foundation.layout.*
import androidx.compose.foundation.shape.CircleShape
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.material3.*
import androidx.compose.runtime.*
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.clip
import androidx.compose.ui.geometry.Offset
import androidx.compose.ui.graphics.Brush
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.graphics.StrokeCap
import androidx.compose.ui.graphics.drawscope.Stroke
import androidx.compose.ui.graphics.vector.ImageVector
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.text.input.VisualTransformation
import androidx.compose.ui.text.style.TextOverflow
import androidx.compose.ui.unit.Dp
import androidx.compose.ui.unit.dp
import androidx.compose.ui.unit.sp
import androidx.compose.foundation.Canvas
import com.example.thimarv1.data.MetricStatus
import com.example.thimarv1.ui.theme.*

// ── Color helpers ─────────────────────────────
fun statusColor(s: MetricStatus): Color = when (s) {
    MetricStatus.GREEN -> GreenColor
    MetricStatus.AMBER -> AmberColor
    MetricStatus.RED   -> RedColor
    MetricStatus.BLUE  -> BlueColor
}

fun statusBg(s: MetricStatus): Color = when (s) {
    MetricStatus.GREEN -> Green12
    MetricStatus.AMBER -> Amber12
    MetricStatus.RED   -> Red12
    MetricStatus.BLUE  -> Blue12
}

// ── Status dot ────────────────────────────────
@Composable
fun StatusDot(status: MetricStatus, size: Dp = 8.dp) {
    Box(
        modifier = Modifier
            .size(size)
            .background(statusColor(status), CircleShape)
    )
}

// ── Pill badge ────────────────────────────────
@Composable
fun AppPill(
    text: String,
    status: MetricStatus = MetricStatus.GREEN,
    solid: Boolean = false,
    modifier: Modifier = Modifier,
) {
    val c  = statusColor(status)
    val bg = if (solid) c else statusBg(status)
    Box(
        modifier = modifier
            .background(bg, RoundedCornerShape(20.dp))
            .border(if (solid) 0.dp else 1.dp, c.copy(alpha = 0.2f), RoundedCornerShape(20.dp))
            .padding(horizontal = if (solid) 9.dp else 12.dp, vertical = if (solid) 3.dp else 5.dp),
        contentAlignment = Alignment.Center,
    ) {
        Text(
            text       = text,
            color      = if (solid) DarkLeafGreen else c,
            fontSize   = if (solid) 10.sp else 13.sp,
            fontWeight = FontWeight.SemiBold,
            maxLines   = 1,
        )
    }
}

// ── Status pill (Online / Offline / Needs Calibration) ──
@Composable
fun StatusPill(state: String) {
    val (status, label) = when (state) {
        "online"  -> MetricStatus.GREEN to "Online"
        "offline" -> MetricStatus.RED   to "Offline"
        "calib"   -> MetricStatus.AMBER to "Needs Calibration"
        else      -> MetricStatus.GREEN to "Online"
    }
    Row(
        modifier = Modifier
            .background(statusBg(status), RoundedCornerShape(20.dp))
            .border(1.dp, statusColor(status).copy(alpha = 0.2f), RoundedCornerShape(20.dp))
            .padding(horizontal = 10.dp, vertical = 5.dp),
        verticalAlignment = Alignment.CenterVertically,
        horizontalArrangement = Arrangement.spacedBy(6.dp),
    ) {
        StatusDot(status, 7.dp)
        Text(label, color = statusColor(status), fontSize = 11.sp, fontWeight = FontWeight.SemiBold)
    }
}

// ── Signal bars ───────────────────────────────
@Composable
fun SignalBars(level: Int, status: MetricStatus = MetricStatus.GREEN) {
    val color = statusColor(status)
    Row(
        horizontalArrangement = Arrangement.spacedBy(3.dp),
        verticalAlignment = Alignment.Bottom,
        modifier = Modifier.height(14.dp),
    ) {
        listOf(6.dp, 10.dp, 14.dp).forEachIndexed { i, h ->
            Box(
                modifier = Modifier
                    .width(4.dp)
                    .height(h)
                    .background(if (i < level) color else BorderColor, RoundedCornerShape(1.5.dp))
            )
        }
    }
}

// ── Card ──────────────────────────────────────
@Composable
fun AppCard(
    modifier: Modifier = Modifier,
    accentColor: Color? = null,
    onClick: (() -> Unit)? = null,
    content: @Composable ColumnScope.() -> Unit,
) {
    val shape       = RoundedCornerShape(16.dp)
    val borderColor = accentColor?.copy(alpha = 0.25f) ?: BorderColor
    val mod = if (onClick != null)
        modifier.clip(shape).clickable(onClick = onClick)
    else
        modifier
    Column(
        modifier = mod
            .background(SurfaceColor, shape)
            .border(1.dp, borderColor, shape)
            .padding(16.dp),
        content = content,
    )
}

// ── Primary button ────────────────────────────
@Composable
fun AppButton(
    text: String,
    onClick: () -> Unit,
    modifier: Modifier = Modifier,
    enabled: Boolean = true,
) {
    Button(
        onClick  = onClick,
        enabled  = enabled,
        modifier = modifier.fillMaxWidth().height(52.dp),
        shape    = RoundedCornerShape(12.dp),
        colors   = ButtonDefaults.buttonColors(
            containerColor         = GreenColor,
            contentColor           = DarkLeafGreen,
            disabledContainerColor = Color(0xFF1C2A20),
            disabledContentColor   = Text3Color,
        ),
        elevation = ButtonDefaults.buttonElevation(defaultElevation = 0.dp),
    ) {
        Text(text, fontWeight = FontWeight.Bold, fontSize = 15.sp)
    }
}

// ── Input field ───────────────────────────────
@Composable
fun AppInputField(
    value: String,
    onValueChange: (String) -> Unit,
    placeholder: String,
    leadingIcon: ImageVector? = null,
    trailingContent: @Composable (() -> Unit)? = null,
    visualTransformation: VisualTransformation = VisualTransformation.None,
) {
    OutlinedTextField(
        value            = value,
        onValueChange    = onValueChange,
        modifier         = Modifier.fillMaxWidth(),
        placeholder      = { Text(placeholder, color = Text3Color, fontSize = 15.sp) },
        leadingIcon      = leadingIcon?.let { iv ->
            { Icon(iv, contentDescription = null, tint = Text2Color, modifier = Modifier.size(18.dp)) }
        },
        trailingIcon     = trailingContent,
        visualTransformation = visualTransformation,
        singleLine       = true,
        shape            = RoundedCornerShape(10.dp),
        colors           = OutlinedTextFieldDefaults.colors(
            focusedTextColor       = TextColor,
            unfocusedTextColor     = TextColor,
            focusedBorderColor     = GreenColor,
            unfocusedBorderColor   = BorderColor,
            cursorColor            = GreenColor,
            focusedContainerColor  = BgColor,
            unfocusedContainerColor= BgColor,
            focusedLeadingIconColor= GreenColor,
        ),
        textStyle = LocalTextStyle.current.copy(
            fontSize   = 15.sp,
            fontWeight = FontWeight.Medium,
            color      = TextColor,
        ),
    )
}

// ── Section label ─────────────────────────────
@Composable
fun SectionLabel(text: String, modifier: Modifier = Modifier) {
    Text(
        text          = text.uppercase(),
        color         = Text3Color,
        fontSize      = 11.sp,
        fontWeight    = FontWeight.Bold,
        letterSpacing = 0.88.sp,
        modifier      = modifier,
    )
}

// ── Screen header ─────────────────────────────
@Composable
fun ScreenHeader(
    title: String,
    subtitle: String? = null,
    eyebrow: String? = null,
    action: @Composable (() -> Unit)? = null,
    big: Boolean = false,
) {
    Row(
        modifier = Modifier
            .fillMaxWidth()
            .padding(horizontal = 20.dp, vertical = 14.dp),
        horizontalArrangement = Arrangement.SpaceBetween,
        verticalAlignment     = Alignment.CenterVertically,
    ) {
        Column(modifier = Modifier.weight(1f)) {
            if (eyebrow != null) {
                Text(eyebrow, color = Text2Color, fontSize = 13.sp, fontWeight = FontWeight.Medium)
                Spacer(Modifier.height(2.dp))
            }
            Text(
                title,
                color         = TextColor,
                fontSize      = if (big) 28.sp else 22.sp,
                fontWeight    = FontWeight.Bold,
                letterSpacing = (-0.22).sp,
                maxLines      = 1,
                overflow      = TextOverflow.Ellipsis,
            )
            if (subtitle != null) {
                Spacer(Modifier.height(4.dp))
                Text(subtitle, color = Text2Color, fontSize = 13.sp)
            }
        }
        action?.invoke()
    }
}

// ── Circular icon button ──────────────────────
@Composable
fun AppIconButton(
    icon: ImageVector,
    onClick: () -> Unit,
    badge: Boolean = false,
) {
    Box(
        modifier = Modifier
            .size(42.dp)
            .background(SurfaceColor, RoundedCornerShape(12.dp))
            .border(1.dp, BorderColor, RoundedCornerShape(12.dp))
            .clip(RoundedCornerShape(12.dp))
            .clickable(onClick = onClick),
        contentAlignment = Alignment.Center,
    ) {
        Icon(icon, contentDescription = null, tint = TextColor, modifier = Modifier.size(20.dp))
        if (badge) {
            Box(
                modifier = Modifier
                    .align(Alignment.TopEnd)
                    .padding(8.dp)
                    .size(8.dp)
                    .background(RedColor, CircleShape)
                    .border(2.dp, SurfaceColor, CircleShape)
            )
        }
    }
}

// ── Brand logo ────────────────────────────────
@Composable
fun Logo(size: Dp = 64.dp) {
    val leafGreen = GreenColor
    Canvas(modifier = Modifier.size(size)) {
        val w  = this.size.width
        val h  = this.size.height
        val cx = w / 2
        val cy = h / 2
        val r  = w * 0.43f

        // leaf outline (simplified oval)
        drawCircle(color = leafGreen, radius = r, style = Stroke(width = w * 0.05f, cap = StrokeCap.Round))

        // center vein (vertical line)
        drawLine(leafGreen, Offset(cx, cy - r * 0.55f), Offset(cx, cy + r * 0.7f), strokeWidth = w * 0.038f, cap = StrokeCap.Round)

        // branch lines
        drawLine(leafGreen, Offset(cx, cy - r * 0.15f), Offset(cx - r * 0.52f, cy - r * 0.52f), strokeWidth = w * 0.032f, cap = StrokeCap.Round)
        drawLine(leafGreen, Offset(cx, cy + r * 0.15f), Offset(cx + r * 0.52f, cy - r * 0.15f), strokeWidth = w * 0.032f, cap = StrokeCap.Round)

        // nodes (hollow circles)
        drawCircle(color = BgColor,     radius = w * 0.085f, center = Offset(cx - r * 0.52f, cy - r * 0.52f))
        drawCircle(color = leafGreen,   radius = w * 0.085f, center = Offset(cx - r * 0.52f, cy - r * 0.52f), style = Stroke(width = w * 0.032f))
        drawCircle(color = BgColor,     radius = w * 0.075f, center = Offset(cx + r * 0.52f, cy - r * 0.15f))
        drawCircle(color = leafGreen,   radius = w * 0.075f, center = Offset(cx + r * 0.52f, cy - r * 0.15f), style = Stroke(width = w * 0.032f))

        // top filled node
        drawCircle(color = leafGreen, radius = w * 0.10f, center = Offset(cx, cy - r * 0.55f))
    }
}

// ── Plant illustration (onboarding slide 3) ───
@Composable
fun PlantIllustration() {
    Canvas(modifier = Modifier.size(160.dp, 170.dp)) {
        val w = size.width
        val h = size.height

        val sw = 2.4f.dp.toPx()

        // Stem
        drawLine(GreenColor, Offset(w * .5f, h * .565f), Offset(w * .5f, h * .26f),
            strokeWidth = 2.6f.dp.toPx(), cap = StrokeCap.Round)

        // Left leaf
        val leafL = androidx.compose.ui.graphics.Path().apply {
            moveTo(w * .5f, h * .41f)
            cubicTo(w * .28f, h * .38f, w * .18f, h * .28f, w * .18f, h * .2f)
            cubicTo(w * .36f, h * .22f, h * .47f, h * .31f, w * .5f, h * .39f)
        }
        drawPath(leafL, GreenColor, style = Stroke(sw, cap = StrokeCap.Round))

        // Right leaf
        val leafR = androidx.compose.ui.graphics.Path().apply {
            moveTo(w * .5f, h * .35f)
            cubicTo(w * .72f, h * .32f, w * .82f, h * .22f, w * .82f, h * .15f)
            cubicTo(w * .64f, h * .17f, w * .53f, h * .26f, w * .5f, h * .34f)
        }
        drawPath(leafR, GreenColor, style = Stroke(sw, cap = StrokeCap.Round))

        // Top node (filled)
        drawCircle(GreenColor, radius = 3.4f.dp.toPx(), center = Offset(w * .5f, h * .24f))

        // Net pot
        drawRect(Text2Color, Offset(w * .3f, h * .565f), androidx.compose.ui.geometry.Size(w * .4f, h * .094f),
            style = Stroke(2.dp.toPx()))

        // Vessel (trapezoid)
        val vessel = androidx.compose.ui.graphics.Path().apply {
            moveTo(w * .19f, h * .659f)
            lineTo(w * .81f, h * .659f)
            lineTo(w * .74f, h * .953f)
            cubicTo(w * .74f, h * .953f, w * .69f, h * .988f, w * .63f, h * .988f)
            lineTo(w * .37f, h * .988f)
            cubicTo(w * .31f, h * .988f, w * .26f, h * .953f, w * .26f, h * .953f)
            close()
        }
        drawPath(vessel, BlueColor, style = Stroke(sw, cap = StrokeCap.Round,
            join = androidx.compose.ui.graphics.StrokeJoin.Round))

        // Water line inside vessel
        val wavePath = androidx.compose.ui.graphics.Path().apply {
            moveTo(w * .23f, h * .729f)
            cubicTo(w * .32f, h * .694f, w * .38f, h * .765f, w * .5f, h * .729f)
            cubicTo(w * .62f, h * .694f, w * .68f, h * .765f, w * .77f, h * .729f)
        }
        drawPath(wavePath, BlueColor.copy(alpha = .6f), style = Stroke(2.dp.toPx(), cap = StrokeCap.Round))
    }
}
