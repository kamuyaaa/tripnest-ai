import { BookOpen, MapPin, Utensils } from 'lucide-react';
import PageTitle from '../components/PageTitle.jsx';

const guides = [
  { title: 'First-time Bali Guide', detail: 'Neighborhoods, transport, customs, and safety basics.', icon: MapPin },
  { title: 'Food Experiences', detail: 'Warungs, beach clubs, cooking classes, and coffee tastings.', icon: Utensils },
  { title: 'Culture & Etiquette', detail: 'Temple clothing, ceremonies, tipping, and local greetings.', icon: BookOpen },
];

export default function TravelGuide() {
  return (
    <section>
      <PageTitle icon={BookOpen} title="Travel Guide" subtitle="Practical guides for planning smoother trips." />
      <div className="guide-grid">
        {guides.map(({ title, detail, icon: Icon }) => (
          <article className="side-card guide-card" key={title}>
            <Icon size={28} />
            <h2>{title}</h2>
            <p>{detail}</p>
            <button className="secondary-button" type="button">Read Guide</button>
          </article>
        ))}
      </div>
    </section>
  );
}
