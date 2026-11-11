import { useState } from 'react'
import './App.css'
import Salary from './pages/Salary'
import Test from './pages/Test'

function App() {
  const [ContractualSalary, setContractualSalary] = useState(0)

  return (
    <>
      <Salary />
    </>
  )
}

export default App
