const states = [
"Alabama", "Arizona", "California", "Colorado", "Connecticut", "Florida",
"Georgia", "Illinois", "Indiana", "Kentucky", "Louisiana", "Maryland",
"Massachusetts", "Michigan", "Minnesota", "Missouri", "New Jersey",
"New York", "North Carolina", "Ohio", "Oklahoma", "Oregon",
"Pennsylvania", "South Carolina", "Tennessee", "Texas", "Virginia", "Washington"];


const ServiceAreaSection = () => {
  return (
    <section className="bg-surface py-16 md:py-20">
      <div className="container mx-auto px-4 text-secondary-foreground">
        <h2 className="text-2xl font-bold text-center mb-12 md:text-4xl text-primary">
          Service Areas
        </h2>
        <div className="max-w-4xl mx-auto grid md:grid-cols-2 gap-10 items-start">
          <div>
            <p className="mb-4 text-sm text-secondary-foreground">
              We proudly serve dumpster rental customers across {states.length} states — and growing.
            </p>
            <div className="grid grid-cols-2 gap-x-6 gap-y-1">
              {states.map((s) =>
              <p key={s} className="text-sm py-1 border-b border-border text-secondary-foreground">
                  {s}
                </p>
              )}
            </div>
          </div>
          <div className="flex items-center justify-center">
            <div className="bg-surface rounded-xl p-8 w-full aspect-[4/3] flex items-center justify-center text-primary">
              <div className="text-center">
                <div className="text-6xl mb-3">🗺️</div>
                <p className="text-lg font-semibold text-secondary-foreground">{states.length} States</p>
                <p className="text-sm text-secondary-foreground">& Expanding Nationwide</p>
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>);

};

export default ServiceAreaSection;