
import { useReducer } from "react";

import { initialSalary } from "../config/initialSalary";
import { salaryEngine } from "../engine/salaryCalculations";

const initialState = {
    inputs: { ...initialSalary },

    values: salaryEngine.calculateAll(initialSalary),
};

function salaryReducer(state, action) {
    switch (action.type) {
        case "UPDATE_FIELD": {
            const { name, value } = action.payload;

            const inputs = {
                ...state.inputs,
                [name]: value,
            };

            const values = salaryEngine.update(
                state.values,
                { [name]: value }
            );

            return {
                inputs,
                values,
            };
        }

        case "UPDATE_FIELDS": {
            const changes = action.payload;

            const inputs = {
                ...state.inputs,
                ...changes,
            };

            const values = salaryEngine.update(
                state.values,
                changes
            );

            return {
                inputs,
                values,
            };
        }

        case "RESET": {
            const inputs = { ...initialSalary };

            return {
                inputs,
                values: salaryEngine.calculateAll(inputs),
            };
        }

        default:
            return state;
    }
}

export default function useSalary() {
    const [state, dispatch] = useReducer(
        salaryReducer,
        initialState
    );

    const updateField = (name, value) => {
        dispatch({
            type: "UPDATE_FIELD",
            payload: { name, value },
        });
    };

    const updateFields = (changes) => {
        dispatch({
            type: "UPDATE_FIELDS",
            payload: changes,
        });
    };

    const resetSalary = () => {
        dispatch({ type: "RESET" });
    };

    return {
        salaryData: state.inputs,
        calculatedSalary: state.values,

        updateField,
        updateFields,
        resetSalary,
    };
}
