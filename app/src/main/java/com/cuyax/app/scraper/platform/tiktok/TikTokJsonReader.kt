package com.cuyax.app.scraper.platform.tiktok

/**
 * Dependency-free recursive RFC-8259 JSON parser so TikTok HTML hydration JSON
 * and oEmbed responses parse identically on Android and pure JVM unit tests
 * without hitting Android framework org.json stubs.
 */
object TikTokJsonReader {
    fun parseObject(raw: String): Map<String, Any?>? {
        return parse(raw) as? Map<String, Any?>
    }

    fun parse(raw: String): Any? {
        val trimmed = raw.trim()
        if (trimmed.isEmpty()) return null
        return runCatching {
            val cursor = Cursor(trimmed)
            val value = cursor.readValue()
            cursor.skipWhitespace()
            if (cursor.hasMore()) null else value
        }.getOrNull()
    }

    @Suppress("UNCHECKED_CAST")
    fun obj(node: Any?, key: String): Map<String, Any?>? {
        return (node as? Map<String, Any?>)?.get(key) as? Map<String, Any?>
    }

    @Suppress("UNCHECKED_CAST")
    fun arr(node: Any?, key: String): List<Any?>? {
        return (node as? Map<String, Any?>)?.get(key) as? List<Any?>
    }

    @Suppress("UNCHECKED_CAST")
    fun str(node: Any?, key: String): String? {
        val value = (node as? Map<String, Any?>)?.get(key) ?: return null
        return value as? String
    }

    @Suppress("UNCHECKED_CAST")
    fun long(node: Any?, key: String): Long? {
        val value = (node as? Map<String, Any?>)?.get(key) ?: return null
        return when (value) {
            is Number -> value.toLong()
            is String -> value.toLongOrNull()
            else -> null
        }
    }

    @Suppress("UNCHECKED_CAST")
    fun int(node: Any?, key: String): Int? = long(node, key)?.toInt()

    private class Cursor(private val input: String) {
        private var index = 0

        fun hasMore(): Boolean = index < input.length

        fun skipWhitespace() {
            while (index < input.length && input[index].isWhitespace()) {
                index++
            }
        }

        fun readValue(): Any? {
            skipWhitespace()
            if (!hasMore()) error("Unexpected end of JSON")
            return when (val ch = input[index]) {
                '{' -> readObject()
                '[' -> readArray()
                '"' -> readString()
                't', 'f' -> readBoolean()
                'n' -> readNull()
                '-', in '0'..'9' -> readNumber()
                else -> error("Unexpected character '$ch' at index $index")
            }
        }

        private fun readObject(): Map<String, Any?> {
            expect('{')
            val map = LinkedHashMap<String, Any?>()
            skipWhitespace()
            if (peek('}')) {
                index++
                return map
            }
            while (true) {
                skipWhitespace()
                val key = readString()
                skipWhitespace()
                expect(':')
                val value = readValue()
                map[key] = value
                skipWhitespace()
                when {
                    peek(',') -> index++
                    peek('}') -> {
                        index++
                        return map
                    }
                    else -> error("Expected ',' or '}' in object at $index")
                }
            }
        }

        private fun readArray(): List<Any?> {
            expect('[')
            val list = ArrayList<Any?>()
            skipWhitespace()
            if (peek(']')) {
                index++
                return list
            }
            while (true) {
                list.add(readValue())
                skipWhitespace()
                when {
                    peek(',') -> index++
                    peek(']') -> {
                        index++
                        return list
                    }
                    else -> error("Expected ',' or ']' in array at $index")
                }
            }
        }

        private fun readString(): String {
            expect('"')
            val sb = StringBuilder()
            while (hasMore()) {
                val ch = input[index++]
                when (ch) {
                    '"' -> return sb.toString()
                    '\\' -> {
                        if (!hasMore()) error("Unterminated escape")
                        when (val esc = input[index++]) {
                            '"' -> sb.append('"')
                            '\\' -> sb.append('\\')
                            '/' -> sb.append('/')
                            'b' -> sb.append('\b')
                            'f' -> sb.append('\u000C')
                            'n' -> sb.append('\n')
                            'r' -> sb.append('\r')
                            't' -> sb.append('\t')
                            'u' -> {
                                if (index + 4 > input.length) error("Invalid unicode escape")
                                val hex = input.substring(index, index + 4)
                                sb.append(hex.toInt(16).toChar())
                                index += 4
                            }
                            else -> error("Unknown escape \\$esc")
                        }
                    }
                    else -> sb.append(ch)
                }
            }
            error("Unterminated JSON string")
        }

        private fun readBoolean(): Boolean {
            return if (input.startsWith("true", index)) {
                index += 4
                true
            } else if (input.startsWith("false", index)) {
                index += 5
                false
            } else {
                error("Invalid boolean at $index")
            }
        }

        private fun readNull(): Any? {
            if (input.startsWith("null", index)) {
                index += 4
                return null
            }
            error("Invalid null at $index")
        }

        private fun readNumber(): Number {
            val start = index
            if (peek('-')) index++
            while (hasMore() && input[index].isDigit()) index++
            var isFloat = false
            if (peek('.')) {
                isFloat = true
                index++
                while (hasMore() && input[index].isDigit()) index++
            }
            if (peek('e') || peek('E')) {
                isFloat = true
                index++
                if (peek('+') || peek('-')) index++
                while (hasMore() && input[index].isDigit()) index++
            }
            val token = input.substring(start, index)
            return if (isFloat) token.toDouble() else token.toLong()
        }

        private fun expect(expected: Char) {
            if (!hasMore() || input[index] != expected) {
                error("Expected '$expected' at index $index")
            }
            index++
        }

        private fun peek(expected: Char): Boolean = hasMore() && input[index] == expected
    }
}
