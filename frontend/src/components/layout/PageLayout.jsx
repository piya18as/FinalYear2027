

import Sidebar from './Sidebar'
import Topbar from './Topbar'

function PageLayout({ children, title }) {
  return (
    <div className="min-h-screen bg-[#F6F9FC]">
      <Sidebar />

      <div className="min-h-screen pl-72">
        <Topbar title={title} />

        <main className="p-8">
          {children}
        </main>
      </div>
    </div>
  )
}

export default PageLayout
