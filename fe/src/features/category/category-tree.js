export function orderCategoriesAsTree(categories) {
    const categoriesById = new Map(categories.map((category) => [String(category.id), category]))
    const childrenByParentId = new Map()

    categories.forEach((category) => {
        const parentId = category.parent_id == null ? null : String(category.parent_id)
        const hasParent = parentId !== null
            && parentId !== String(category.id)
            && categoriesById.has(parentId)
        const key = hasParent ? parentId : null
        const children = childrenByParentId.get(key) ?? []
        children.push(category)
        childrenByParentId.set(key, children)
    })

    const compareNames = (first, second) => first.name.localeCompare(second.name)
    childrenByParentId.forEach((children) => children.sort(compareNames))

    const orderedCategories = []
    const visited = new Set()
    const addCategoryAndChildren = (category, depth) => {
        const categoryId = String(category.id)
        if (visited.has(categoryId)) return

        visited.add(categoryId)
        orderedCategories.push({ ...category, depth })
        const children = childrenByParentId.get(categoryId) ?? []
        children.forEach((child) => {
            addCategoryAndChildren(child, depth + 1)
        })
    }

    const rootCategories = childrenByParentId.get(null) ?? []
    rootCategories.forEach((category) => {
        addCategoryAndChildren(category, 0)
    })
    categories.slice().sort(compareNames).forEach((category) => {
        addCategoryAndChildren(category, 0)
    })

    return orderedCategories
}
