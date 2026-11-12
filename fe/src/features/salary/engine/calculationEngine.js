
export function createCalculationEngine({
    inputKeys,
    formulas,
}) {
    const inputSet = new Set(inputKeys);
    const formulaMap = new Map();
    const dependents = new Map();

    // 1. Đăng ký công thức
    for (const formula of formulas) {
        if (inputSet.has(formula.key)) {
            throw new Error(
                `Formula "${formula.key}" conflicts with an input`
            );
        }

        if (formulaMap.has(formula.key)) {
            throw new Error(
                `Duplicate formula: "${formula.key}"`
            );
        }

        formulaMap.set(formula.key, formula);
    }

    // 2. Xây dựng quan hệ phụ thuộc ngược
    for (const formula of formulas) {
        for (const dependency of formula.dependencies) {
            const isKnown =
                inputSet.has(dependency) ||
                formulaMap.has(dependency);

            if (!isKnown) {
                throw new Error(
                    `Unknown dependency "${dependency}" in "${formula.key}"`
                );
            }

            if (!dependents.has(dependency)) {
                dependents.set(dependency, new Set());
            }

            dependents.get(dependency).add(formula.key);
        }
    }

    // 3. Xác định thứ tự tính toán (Topological Sort)
    const visited = new Set();
    const visiting = new Set();
    const calculationOrder = [];

    function visit(key) {
        if (visited.has(key)) return;

        if (visiting.has(key)) {
            throw new Error(
                `Circular dependency detected at "${key}"`
            );
        }

        visiting.add(key);

        const formula = formulaMap.get(key);

        for (const dependency of formula.dependencies) {
            if (formulaMap.has(dependency)) {
                visit(dependency);
            }
        }

        visiting.delete(key);
        visited.add(key);
        calculationOrder.push(key);
    }

    for (const key of formulaMap.keys()) {
        visit(key);
    }

    // 4. Tính toán một công thức
    function executeFormula(key, values) {
        const formula = formulaMap.get(key);

        const result = formula.calculate(values);

        if (
            typeof result !== "number" ||
            !Number.isFinite(result)
        ) {
            throw new Error(
                `Invalid result from formula "${key}": ${result}`
            );
        }

        values[key] = result;
    }

    // 5. Tính toàn bộ công thức lần đầu
    function calculateAll(inputs) {
        const values = { ...inputs };

        for (const key of calculationOrder) {
            executeFormula(key, values);
        }

        return values;
    }

    // 6. Tìm tất cả công thức bị ảnh hưởng
    function findAffected(changedKeys) {
        const affected = new Set();
        const queue = [...changedKeys];

        while (queue.length > 0) {
            const currentKey = queue.shift();

            const children = dependents.get(currentKey);

            if (!children) continue;

            for (const child of children) {
                if (!affected.has(child)) {
                    affected.add(child);
                    queue.push(child);
                }
            }
        }

        return affected;
    }

    // 7. Chỉ tính lại những công thức bị ảnh hưởng
    function update(currentValues, changes) {
        const values = {
            ...currentValues,
            ...changes,
        };

        const changedKeys = Object.keys(changes);

        const affected = findAffected(changedKeys);

        for (const key of calculationOrder) {
            if (affected.has(key)) {
                executeFormula(key, values);
            }
        }

        return values;
    }

    return {
        calculateAll,
        update,
        findAffected,
        calculationOrder,
    };
}
