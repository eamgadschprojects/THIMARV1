package com.example.thimarv1.data

import com.google.firebase.Firebase
import com.google.firebase.auth.auth
import com.google.firebase.database.DataSnapshot
import com.google.firebase.database.DatabaseError
import com.google.firebase.database.ValueEventListener
import com.google.firebase.database.database
import kotlinx.coroutines.channels.awaitClose
import kotlinx.coroutines.flow.Flow
import kotlinx.coroutines.flow.callbackFlow
import kotlinx.coroutines.tasks.await

data class SensorReadings(
    val temperature: Double?  = null,
    val ph: Double?           = null,
    val tds: Double?          = null,
    val waterPresent: Boolean? = null,
    val lastUpdated: Long?    = null,  // Unix ms written by ESP32
    // relay states
    val relayFan: Boolean?      = null,
    val relayNutrient1: Boolean? = null,
    val relayNutrient2: Boolean? = null,
    val relayPhDown: Boolean?   = null,
    val relayWater: Boolean?    = null,
)

object SensorRepository {
    private val db = Firebase.database(
        "https://hydroponic-monitor-20c27-default-rtdb.asia-southeast1.firebasedatabase.app"
    )

    fun readings(): Flow<SensorReadings> = callbackFlow {
        // anonymous sign-in required by Firebase rules
        if (Firebase.auth.currentUser == null) {
            try { Firebase.auth.signInAnonymously().await() }
            catch (e: Exception) { close(e); return@callbackFlow }
        }

        val ref = db.getReference("sensors")
        val listener = object : ValueEventListener {
            override fun onDataChange(snapshot: DataSnapshot) {
                trySend(
                    SensorReadings(
                        temperature  = snapshot.child("temperature").getValue(Double::class.java),
                        ph           = snapshot.child("ph").getValue(Double::class.java),
                        tds          = snapshot.child("tds").getValue(Double::class.java),
                        waterPresent = snapshot.child("waterPresent").getValue(Boolean::class.java),
                        lastUpdated  = snapshot.child("lastUpdated").getValue(Long::class.java),
                        relayFan       = snapshot.child("relay/fan").getValue(Boolean::class.java),
                        relayNutrient1 = snapshot.child("relay/nutrient1").getValue(Boolean::class.java),
                        relayNutrient2 = snapshot.child("relay/nutrient2").getValue(Boolean::class.java),
                        relayPhDown    = snapshot.child("relay/phDown").getValue(Boolean::class.java),
                        relayWater     = snapshot.child("relay/water").getValue(Boolean::class.java),
                    )
                )
            }
            override fun onCancelled(error: DatabaseError) = Unit
        }
        ref.addValueEventListener(listener)
        awaitClose { ref.removeEventListener(listener) }
    }
}
