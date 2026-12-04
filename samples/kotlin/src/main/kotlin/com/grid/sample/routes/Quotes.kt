package com.grid.sample.routes

import com.fasterxml.jackson.databind.JsonNode
import com.lightspark.grid.models.quotes.QuoteCreateParams
import com.lightspark.grid.models.quotes.QuoteCreateParams.LockedCurrencySide
import com.lightspark.grid.models.quotes.QuoteCreateParams.PurposeOfPayment
import com.lightspark.grid.models.quotes.QuoteExecuteParams
import com.lightspark.grid.models.quotes.QuoteSourceOneOf
import com.lightspark.grid.models.quotes.QuoteDestinationOneOf
import com.grid.sample.GridClientBuilder
import com.grid.sample.JsonUtils
import com.grid.sample.Log
import com.grid.sample.SessionRegistry
import com.grid.sample.optText
import io.ktor.http.*
import io.ktor.server.request.*
import io.ktor.server.response.*
import io.ktor.server.routing.*

fun Route.quoteRoutes() {
    route("/api/quotes") {
        post {
            try {
                val body = call.receiveText()
                val json = JsonUtils.mapper.readTree(body)
                Log.incoming("POST", "/api/quotes", body)

                val sourceNode = json.get("source")
                val source = buildQuoteSource(sourceNode)

                val destNode = json.get("destination")
                val destination = buildQuoteDestination(destNode)

                val params = QuoteCreateParams.builder()
                    .source(source)
                    .destination(destination)
                    .lockedCurrencyAmount(json.get("lockedCurrencyAmount").asLong())
                    .lockedCurrencySide(
                        when (json.optText("lockedCurrencySide")?.uppercase()) {
                            "RECEIVING" -> LockedCurrencySide.RECEIVING
                            else -> LockedCurrencySide.SENDING
                        }
                    )
                    .apply {
                        json.optText("description")?.let { description(it) }
                        json.optText("purposeOfPayment")?.let {
                            purposeOfPayment(PurposeOfPayment.of(it))
                        }
                    }
                    .build()

                Log.gridRequest("quotes.create", body)
                val quote = GridClientBuilder.client.quotes().create(params)
                val responseJson = JsonUtils.prettyPrint(quote)
                Log.gridResponse("quotes.create", responseJson)

                val sessionId = call.request.header("X-Session-Id")
                val quoteId = JsonUtils.mapper.readTree(responseJson).get("id")?.asText()
                SessionRegistry.tag(quoteId, sessionId)

                call.respondText(responseJson, ContentType.Application.Json, HttpStatusCode.Created)
            } catch (e: UnsupportedSourceTypeException) {
                call.respondText(
                    JsonUtils.mapper.writeValueAsString(mapOf("error" to e.message)),
                    ContentType.Application.Json,
                    HttpStatusCode.BadRequest
                )
            } catch (e: Exception) {
                Log.gridError("quotes.create", e)
                call.respondText(
                    """{"error": "${e.message}"}""",
                    ContentType.Application.Json,
                    HttpStatusCode.InternalServerError
                )
            }
        }

        post("/{quoteId}/execute") {
            try {
                val quoteId = call.parameters["quoteId"]
                    ?: return@post call.respondText(
                        """{"error": "quoteId is required"}""",
                        ContentType.Application.Json,
                        HttpStatusCode.BadRequest
                    )

                // Withdrawals from a Global Account require a client-supplied
                // Grid-Wallet-Signature; for non-wallet quotes the header is absent.
                val signature = call.request.headers["Grid-Wallet-Signature"]
                val idempotencyKey = call.request.headers["Idempotency-Key"]
                Log.incoming("POST", "/api/quotes/$quoteId/execute")

                val params = QuoteExecuteParams.builder()
                    .quoteId(quoteId)
                    .apply {
                        signature?.let { gridWalletSignature(it) }
                        idempotencyKey?.let { idempotencyKey(it) }
                    }
                    .build()

                Log.gridRequest("quotes.execute", "quoteId=$quoteId signed=${signature != null}")
                val quote = GridClientBuilder.client.quotes().execute(params)
                val responseJson = JsonUtils.prettyPrint(quote)
                Log.gridResponse("quotes.execute", responseJson)

                call.respondText(responseJson, ContentType.Application.Json, HttpStatusCode.OK)
            } catch (e: Exception) {
                Log.gridError("quotes.execute", e)
                call.respondText(
                    """{"error": "${e.message}"}""",
                    ContentType.Application.Json,
                    HttpStatusCode.InternalServerError
                )
            }
        }
    }
}

private class UnsupportedSourceTypeException(sourceType: String) :
    Exception("This sample does not support sourceType $sourceType")

private fun buildQuoteSource(sourceNode: JsonNode): QuoteSourceOneOf {
    val sourceType = sourceNode.optText("sourceType")
    if (sourceType != null && sourceType != "REALTIME_FUNDING" && sourceType != "ACCOUNT") {
        throw UnsupportedSourceTypeException(sourceType)
    }

    if (sourceType == "REALTIME_FUNDING" || (sourceType == null && sourceNode.has("currency"))) {
        val realtimeSource = QuoteSourceOneOf.RealtimeFunding.builder()
            .currency(sourceNode.get("currency").asText())
            .apply {
                sourceNode.optText("customerId")?.let { customerId(it) }
                // Required when funding from a crypto currency (e.g. USDC): selects the
                // network the customer deposits on so the right deposit address is issued.
                sourceNode.optText("cryptoNetwork")?.let { cryptoNetwork(it) }
            }
            .build()
        return QuoteSourceOneOf.ofRealtimeFunding(realtimeSource)
    }

    val accountSource = QuoteSourceOneOf.Account.builder()
        .accountId(sourceNode.get("accountId").asText())
        .apply {
            sourceNode.optText("customerId")?.let { customerId(it) }
        }
        .build()
    return QuoteSourceOneOf.ofAccount(accountSource)
}

private fun buildQuoteDestination(destNode: JsonNode): QuoteDestinationOneOf {
    if (destNode.has("umaAddress")) {
        val umaDest = QuoteDestinationOneOf.UmaAddress.builder()
            .umaAddress(destNode.get("umaAddress").asText())
            .build()
        return QuoteDestinationOneOf.ofUmaAddress(umaDest)
    }

    val accountDest = QuoteDestinationOneOf.Account.builder()
        .accountId(destNode.get("accountId").asText())
        .apply {
            destNode.optText("paymentRail")?.let {
                paymentRail(QuoteDestinationOneOf.Account.PaymentRail.of(it))
            }
        }
        .build()
    return QuoteDestinationOneOf.ofAccount(accountDest)
}
