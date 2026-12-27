import BackButton from "@/components/ui/BackButton";

function Join() {
  return <span className="text-blue">Join</span>;
}

export default function HelpPage() {
  return (
    <div className="pb-12">
      {/* Heading row */}
      <div className="flex items-center justify-between max-w-3xl mb-section">
        <h1 className="text-page font-bold text-black">Help</h1>
        <BackButton href="/summary" />
      </div>

      <div className="flex flex-col gap-8 max-w-3xl text-black text-base leading-relaxed">
        {/* Intro */}
        <p>
          Welcome to the help page for <Join />, your guide to using our kanban
          project management tool. Here, we&apos;ll provide an overview of what{" "}
          <Join /> is, how it can benefit you, and how to use it.
        </p>

        {/* What is Join? */}
        <div className="flex flex-col gap-4">
          <h2 className="text-heading font-bold">What is Join?</h2>
          <div className="flex flex-col gap-4">
            <p>
              <Join /> is a kanban-based project management tool designed and
              built by a group of dedicated students as part of their web
              development bootcamp at the Developer Akademie.
            </p>
            <p>
              Kanban, a Japanese term meaning &quot;billboard&quot;, is a highly
              effective method to visualize work, limit work-in-progress, and
              maximize efficiency (or flow). <Join /> leverages the principles
              of kanban to help users manage their tasks and projects in an
              intuitive, visual interface.
            </p>
            <p>
              It is important to note that <Join /> is designed as an
              educational exercise and is not intended for extensive business
              usage. While we strive to ensure the best possible user
              experience, we cannot guarantee consistent availability,
              reliability, accuracy, or other aspects of quality regarding{" "}
              <Join />.
            </p>
          </div>
        </div>

        {/* How to use it */}
        <h2 className="text-heading font-bold">How to use it</h2>
        <div className="flex flex-col gap-4">
          <p>
            Here is a step-by-step guide on how to use <Join />:
          </p>
          <div className="flex flex-col gap-4">
            {/* Step 1 */}
            <div className="flex gap-4 lg:gap-6 items-start">
              <span className="text-xl font-bold shrink-0 w-6">1.</span>
              <div>
                <p className="text-xl font-bold mb-1">Exploring the Board</p>
                <p>
                  When you log in to <Join />, you&apos;ll find a default board.
                  This board represents your project and contains four default
                  lists: &quot;To Do&quot;, &quot;In Progress&quot;, &quot;Await
                  feedback&quot; and &quot;Done&quot;.
                </p>
              </div>
            </div>

            {/* Step 2 */}
            <div className="flex gap-4 lg:gap-6 items-start">
              <span className="text-xl font-bold shrink-0 w-6">2.</span>
              <div>
                <p className="text-xl font-bold mb-1">Creating Contacts</p>
                <p>
                  In <Join />, you can add contacts to collaborate on your
                  projects. Go to the &quot;Contacts&quot; section, click on
                  &quot;New contact&quot;, and fill in the required information.
                  Once added, these contacts can be assigned tasks and they can
                  interact with the tasks on the board.
                </p>
              </div>
            </div>

            {/* Step 3 */}
            <div className="flex gap-4 lg:gap-6 items-start">
              <span className="text-xl font-bold shrink-0 w-6">3.</span>
              <div>
                <p className="text-xl font-bold mb-1">Adding Cards</p>
                <p>
                  Now that you&apos;ve added your contacts, you can start adding
                  cards. Cards represent individual tasks. Click the
                  &quot;+&quot; button under the appropriate list to create a
                  new card. Fill in the task details in the card, like task
                  name, description, due date, assignees, etc.
                </p>
              </div>
            </div>

            {/* Step 4 */}
            <div className="flex gap-4 lg:gap-6 items-start">
              <span className="text-xl font-bold shrink-0 w-6">4.</span>
              <div>
                <p className="text-xl font-bold mb-1">Moving Cards</p>
                <p>
                  As the task moves from one stage to another, you can reflect
                  that on the board by dragging and dropping the card from one
                  list to another.
                </p>
              </div>
            </div>

            {/* Step 5 */}
            <div className="flex gap-4 lg:gap-6 items-start">
              <span className="text-xl font-bold shrink-0 w-6">5.</span>
              <div className="flex flex-col gap-4">
                <div>
                  <p className="text-xl font-bold mb-1">Deleting Cards</p>
                  <p>
                    Once a task is completed, you can either move it to the
                    &quot;Done&quot; list or delete it. Deleting a card will
                    permanently remove it from the board. Please exercise
                    caution when deleting cards, as this action is irreversible.
                  </p>
                </div>
                <p>
                  Remember that using <Join /> effectively requires consistent
                  updates from you and your team to ensure the board reflects
                  the current state of your project.
                </p>
                <p>
                  Have more questions about <Join />? Feel free to contact us at{" "}
                  <a
                    href="mailto:info@marcus-hartmann.net"
                    className="text-blue-hover hover:underline"
                  >
                    info@marcus-hartmann.net
                  </a>
                  . We&apos;re here to help you!
                </p>
              </div>
            </div>
          </div>
        </div>

        {/* Closing */}
        <p className="text-heading font-bold">Enjoy using Join!</p>
      </div>
    </div>
  );
}
