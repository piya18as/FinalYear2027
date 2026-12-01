import { Droplets } from 'lucide-react'
import AssessmentForm from '../components/assessment/AssessmentForm'
import { submitDiabetesAssessment } from '../api/client'

function Diabetes() {
  return (
    <AssessmentForm
      pageTitle="Diabetes Assessment"
      breadcrumb="HEALTH ASSESSMENT / DIABETES"
      heading="Diabetes Risk Assessment"
      subtitle="Enter the health measurements below to submit and store a diabetes assessment record in the NIVORIX backend."
      icon={Droplets}
      accent="purple"
      submitAssessment={submitDiabetesAssessment}
      fallbackError="Failed to submit diabetes assessment."
    />
  )
}

export default Diabetes
