
import useSalary from "./hooks/useSalary";

import SalaryForm from "./components/SalaryForm";
import SalaryTable from "./components/SalaryTable";

export default function SalaryPage() {
    const {
        salaryData,
        updateField,
        calculatedSalary,
        resetSalary,
    } = useSalary();

    return (
        <div className="grid grid-cols-1 gap-4 lg:grid-cols-7">
            <div className="lg:col-span-2">
                <SalaryForm
                    salaryData={salaryData}
                    updateField={updateField}
                />
            </div>

            <div className="lg:col-span-5">
                <SalaryTable
                    salaryData={salaryData}
                    calculatedSalary={calculatedSalary}
                />

                <button
                    type="button"
                    onClick={resetSalary}
                    className="mt-4"
                >
                    Reset
                </button>
            </div>
        </div>
    );
}
