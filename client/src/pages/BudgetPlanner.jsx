import { Calculator, PieChart, Plus, WalletCards } from 'lucide-react';
import PageTitle from '../components/PageTitle.jsx';
import { useAuth } from '../context/AuthContext.jsx';
import { budgetItems } from '../data/travelCatalog.js';
import { formatCurrency } from '../utils/currency.js';

export default function BudgetPlanner() {
  const { user } = useAuth();
  const currency = user?.preferences?.currency || 'KES';
  const total = budgetItems.reduce((sum, item) => sum + item.amount, 0);

  return (
    <section>
      <PageTitle icon={WalletCards} title="Budget Planner" subtitle="Estimate, split, and track your travel spending." actions={<button className="primary-action"><Plus size={18} /> Add Expense</button>} />
      <div className="budget-grid">
        <article className="builder-card">
          <h2><Calculator size={20} /> Bali Getaway Estimate</h2>
          {budgetItems.map((item) => (
            <div className="budget-row" key={item.label}>
              <span>{item.label}</span>
              <div><em style={{ width: `${item.percent}%` }} /></div>
              <strong>{formatCurrency(item.amount, currency)}</strong>
            </div>
          ))}
          <div className="budget-total"><span>Total Budget</span><strong>{formatCurrency(total, currency)}</strong></div>
        </article>
        <article className="side-card">
          <h2><PieChart size={20} /> Smart Tips</h2>
          <p>Shift one premium hotel night to a boutique stay and save around {formatCurrency(120, currency)} without changing the itinerary.</p>
          <p>Book flights 6-8 weeks ahead for the strongest price window on this route.</p>
        </article>
      </div>
    </section>
  );
}
