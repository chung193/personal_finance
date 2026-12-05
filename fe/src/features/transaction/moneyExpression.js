export function evaluateMoneyExpression(expression) {
    if (typeof expression !== "string" || expression.length > 128) return null

    const source = expression
        .replace(/[,\s]/g, "")
        .replace(/[×]/g, "*")
        .replace(/[÷]/g, "/")
        .replace(/[−]/g, "-")
    if (!source) return null

    const tokens = source.match(/\d+|[()+\-*/]/g)
    if (!tokens || tokens.length > 64 || tokens.join("") !== source) return null

    let index = 0
    const isValidNumber = (value) => (
        Number.isFinite(value) && Math.abs(value) <= Number.MAX_SAFE_INTEGER
    )

    const parseExpression = () => {
        let value = parseTerm()
        if (value === null) return null

        while (tokens[index] === "+" || tokens[index] === "-") {
            const operator = tokens[index]
            index += 1
            const nextValue = parseTerm()
            if (nextValue === null) return null

            value = operator === "+" ? value + nextValue : value - nextValue
            if (!isValidNumber(value)) return null
        }

        return value
    }

    const parseTerm = () => {
        let value = parseFactor()
        if (value === null) return null

        while (tokens[index] === "*" || tokens[index] === "/") {
            const operator = tokens[index]
            index += 1
            const nextValue = parseFactor()
            if (nextValue === null || (operator === "/" && nextValue === 0)) return null

            value = operator === "*" ? value * nextValue : value / nextValue
            if (!isValidNumber(value)) return null
        }

        return value
    }

    const parseFactor = () => {
        const token = tokens[index]

        if (token === "+" || token === "-") {
            index += 1
            const value = parseFactor()
            if (value === null) return null
            return token === "-" ? -value : value
        }

        if (token === "(") {
            index += 1
            const value = parseExpression()
            if (value === null || tokens[index] !== ")") return null
            index += 1
            return value
        }

        if (!/^\d+$/.test(token ?? "")) return null

        index += 1
        const value = Number(token)
        return isValidNumber(value) ? value : null
    }

    const result = parseExpression()
    return index === tokens.length && Number.isSafeInteger(result) ? result : null
}
