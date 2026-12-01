import { HeartPulse } from 'lucide-react'
import AssessmentForm from '../components/assessment/AssessmentForm'
import { submitHeartAssessment } from '../api/client'

function HeartDisease() {
  return (
    <AssessmentForm
      pageTitle="Heart Disease Assessment"
      breadcrumb="HEALTH ASSESSMENT / HEART DISEASE"
      heading="Heart Disease Assessment"
      subtitle="Enter the health measurements below to submit and store a heart disease assessment record in the NIVORIX backend."
      icon={HeartPulse}
      accent="rose"
      submitAssessment={submitHeartAssessment}
      fallbackError="Failed to submit heart disease assessment."
    />
  )
}

export default HeartDisease
