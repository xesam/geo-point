package io.github.xesam.geo.cli

import io.github.xesam.geo.Geo
import io.github.xesam.geo.error.GeoException
import io.github.xesam.geo.error.InvalidGeoPointError
import io.github.xesam.geo.error.UnsupportedCRSError
import io.github.xesam.geo.model.CRS
import io.github.xesam.geo.model.GeoPoint
import java.io.File

private data class TransformRequest(
    val id: String,
    val point: GeoPoint,
    val targetCRS: CRS,
)

private data class DistanceRequest(
    val id: String,
    val pointA: GeoPoint,
    val pointB: GeoPoint,
)

private data class ErrorRequest(
    val id: String,
    val input: Map<String, Any?>,
    val targetCRS: CRS,
)

private object JsonParser {
    fun parse(source: String): Any? = Parser(source).parse()

    private class Parser(
        private val source: String,
    ) {
        private var index: Int = 0

        fun parse(): Any? {
            val value = parseValue()
            skipWhitespace()
            require(index == source.length) { "Unexpected trailing content at index $index" }
            return value
        }

        private fun parseValue(): Any? {
            skipWhitespace()
            require(index < source.length) { "Unexpected end of input" }

            return when (val char = source[index]) {
                '{' -> parseObject()
                '[' -> parseArray()
                '"' -> parseString()
                't' -> parseLiteral("true", true)
                'f' -> parseLiteral("false", false)
                'n' -> parseLiteral("null", null)
                '-', in '0'..'9' -> parseNumber()
                else -> error("Unexpected character '$char' at index $index")
            }
        }

        private fun parseObject(): Map<String, Any?> {
            expect('{')
            skipWhitespace()
            val result = linkedMapOf<String, Any?>()
            if (peek() == '}') {
                index += 1
                return result
            }

            while (true) {
                skipWhitespace()
                val key = parseString()
                skipWhitespace()
                expect(':')
                result[key] = parseValue()
                skipWhitespace()
                when (peek()) {
                    ',' -> index += 1
                    '}' -> {
                        index += 1
                        return result
                    }
                    else -> error("Expected ',' or '}' at index $index")
                }
            }
        }

        private fun parseArray(): List<Any?> {
            expect('[')
            skipWhitespace()
            val result = mutableListOf<Any?>()
            if (peek() == ']') {
                index += 1
                return result
            }

            while (true) {
                result += parseValue()
                skipWhitespace()
                when (peek()) {
                    ',' -> index += 1
                    ']' -> {
                        index += 1
                        return result
                    }
                    else -> error("Expected ',' or ']' at index $index")
                }
            }
        }

        private fun parseString(): String {
            expect('"')
            val builder = StringBuilder()
            while (index < source.length) {
                val char = source[index++]
                when (char) {
                    '"' -> return builder.toString()
                    '\\' -> {
                        val escaped = source[index++]
                        builder.append(
                            when (escaped) {
                                '"', '\\', '/' -> escaped
                                'b' -> '\b'
                                'f' -> '\u000C'
                                'n' -> '\n'
                                'r' -> '\r'
                                't' -> '\t'
                                'u' -> {
                                    val hex = source.substring(index, index + 4)
                                    index += 4
                                    hex.toInt(16).toChar()
                                }
                                else -> error("Unsupported escape '$escaped'")
                            },
                        )
                    }
                    else -> builder.append(char)
                }
            }
            error("Unterminated string")
        }

        private fun parseNumber(): Double {
            val start = index
            if (source[index] == '-') {
                index += 1
            }
            while (index < source.length && source[index].isDigit()) {
                index += 1
            }
            if (index < source.length && source[index] == '.') {
                index += 1
                while (index < source.length && source[index].isDigit()) {
                    index += 1
                }
            }
            if (index < source.length && (source[index] == 'e' || source[index] == 'E')) {
                index += 1
                if (index < source.length && (source[index] == '+' || source[index] == '-')) {
                    index += 1
                }
                while (index < source.length && source[index].isDigit()) {
                    index += 1
                }
            }
            return source.substring(start, index).toDouble()
        }

        private fun parseLiteral(token: String, value: Any?): Any? {
            require(source.startsWith(token, index)) { "Expected '$token' at index $index" }
            index += token.length
            return value
        }

        private fun skipWhitespace() {
            while (index < source.length && source[index].isWhitespace()) {
                index += 1
            }
        }

        private fun expect(char: Char) {
            require(peek() == char) { "Expected '$char' at index $index" }
            index += 1
        }

        private fun peek(): Char? = source.getOrNull(index)
    }
}

private object JsonWriter {
    fun write(value: Any?): String {
        return when (value) {
            null -> "null"
            is String -> "\"" + value
                .replace("\\", "\\\\")
                .replace("\"", "\\\"")
                .replace("\n", "\\n")
                .replace("\r", "\\r")
                .replace("\t", "\\t") + "\""
            is Number, is Boolean -> value.toString()
            is Map<*, *> -> value.entries.joinToString(prefix = "{", postfix = "}") { entry ->
                write(entry.key.toString()) + ":" + write(entry.value)
            }
            is Iterable<*> -> value.joinToString(prefix = "[", postfix = "]") { write(it) }
            else -> error("Unsupported JSON value: ${value::class}")
        }
    }
}

@Suppress("UNCHECKED_CAST")
private fun Map<String, Any?>.geoPoint(key: String): GeoPoint {
    val raw = getValue(key) as Map<String, Any?>
    return GeoPoint(
        lat = (raw.getValue("lat") as Number).toDouble(),
        lng = (raw.getValue("lng") as Number).toDouble(),
        crs = CRS.fromValue(raw.getValue("crs") as String),
    )
}

private fun Map<String, Any?>.string(key: String): String = getValue(key) as String

@Suppress("UNCHECKED_CAST")
private fun parseOperations(source: String): List<Map<String, Any?>> {
    val root = JsonParser.parse(source) as Map<String, Any?>
    return root.getValue("operations") as List<Map<String, Any?>>
}

private fun transformRequest(raw: Map<String, Any?>): TransformRequest {
    return TransformRequest(
        id = raw.string("id"),
        point = raw.geoPoint("point"),
        targetCRS = CRS.fromValue(raw.string("targetCRS")),
    )
}

private fun distanceRequest(raw: Map<String, Any?>): DistanceRequest {
    return DistanceRequest(
        id = raw.string("id"),
        pointA = raw.geoPoint("pointA"),
        pointB = raw.geoPoint("pointB"),
    )
}

@Suppress("UNCHECKED_CAST")
private fun errorRequest(raw: Map<String, Any?>): ErrorRequest {
    return ErrorRequest(
        id = raw.string("id"),
        input = raw.getValue("input") as Map<String, Any?>,
        targetCRS = CRS.fromValue(raw.string("targetCRS")),
    )
}

private fun transformResult(request: TransformRequest): Map<String, Any?> {
    return try {
        val result = Geo.transform(request.point, request.targetCRS)
        mapOf(
            "id" to request.id,
            "type" to "transform",
            "status" to "ok",
            "value" to mapOf(
                "lat" to result.lat,
                "lng" to result.lng,
                "crs" to result.crs.name,
            ),
        )
    } catch (error: GeoException) {
        mapOf(
            "id" to request.id,
            "type" to "transform",
            "status" to "error",
            "name" to error::class.simpleName,
            "code" to error.code,
            "message" to error.message,
        )
    }
}

private fun distanceResult(request: DistanceRequest): Map<String, Any?> {
    return try {
        val result = Geo.distance(request.pointA, request.pointB)
        mapOf(
            "id" to request.id,
            "type" to "distance",
            "status" to "ok",
            "value" to result,
        )
    } catch (error: GeoException) {
        mapOf(
            "id" to request.id,
            "type" to "distance",
            "status" to "error",
            "name" to error::class.simpleName,
            "code" to error.code,
            "message" to error.message,
        )
    }
}

private fun errorResult(request: ErrorRequest): Map<String, Any?> {
    return try {
        val result = Geo.transform(coerceGeoPoint(request.input), request.targetCRS)
        mapOf(
            "id" to request.id,
            "type" to "error",
            "status" to "ok",
            "value" to mapOf(
                "lat" to result.lat,
                "lng" to result.lng,
                "crs" to result.crs.name,
            ),
        )
    } catch (error: GeoException) {
        mapOf(
            "id" to request.id,
            "type" to "error",
            "status" to "error",
            "name" to error::class.simpleName,
            "code" to error.code,
            "message" to error.message,
        )
    }
}

private fun coerceNumber(raw: Any?, field: String): Double {
    return when (raw) {
        is Number -> raw.toDouble()
        is String -> {
            if (raw == "NaN") {
                Double.NaN
            } else {
                throw InvalidGeoPointError("$field must be a finite number")
            }
        }
        else -> throw InvalidGeoPointError("$field must be a finite number")
    }
}

private fun coerceGeoPoint(raw: Map<String, Any?>): GeoPoint {
    val lat = coerceNumber(raw["lat"], "lat")
    val lng = coerceNumber(raw["lng"], "lng")
    val crsRaw = raw["crs"] as? String ?: throw UnsupportedCRSError("crs must be one of WGS84, GCJ02, BD09")
    return GeoPoint(
        lat = lat,
        lng = lng,
        crs = CRS.fromValue(crsRaw),
    )
}

fun main(args: Array<String>) {
    require(args.isNotEmpty()) { "Expected request file path" }
    val rawOperations = parseOperations(File(args[0]).readText())
    val results = rawOperations.map { operation ->
        when (operation.string("type")) {
            "transform" -> transformResult(transformRequest(operation))
            "distance" -> distanceResult(distanceRequest(operation))
            "error" -> errorResult(errorRequest(operation))
            else -> error("Unsupported operation type ${operation["type"]}")
        }
    }

    println(JsonWriter.write(mapOf("results" to results)))
}
