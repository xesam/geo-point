package io.github.xesam.geo.support

internal class JsonParser(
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
                    require(index < source.length) { "Unterminated escape sequence" }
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

        error("Unterminated string literal")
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
