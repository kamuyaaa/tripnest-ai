import { useEffect, useState } from 'react';
import { Camera, Globe2, Hotel, IdCard, Languages, Mail, MapPin, Plane, Save, User } from 'lucide-react';
import { useAuth } from '../context/AuthContext.jsx';

const travelStyles = ['Adventure', 'Relaxation', 'Cultural', 'Luxury', 'Budget', 'Solo Travel'];

export default function Profile() {
  const { user, updateProfile } = useAuth();
  const [formData, setFormData] = useState({});
  const [status, setStatus] = useState('');

  useEffect(() => {
    setFormData({
      fullName: user?.fullName || '',
      email: user?.email || '',
      phoneNumber: user?.phoneNumber || '',
      dateOfBirth: user?.dateOfBirth || '',
      nationality: user?.nationality || '',
      gender: user?.gender || '',
      bio: user?.bio || 'Travel enthusiast, adventure seeker, and photography lover.',
      homeTown: user?.homeTown || '',
      language: user?.language || user?.preferences?.language || 'English',
      profilePicture: user?.profilePicture || '',
    });
  }, [user]);

  function updateField(event) {
    setFormData((current) => ({ ...current, [event.target.name]: event.target.value }));
  }

  async function handleSubmit(event) {
    event.preventDefault();
    setStatus('');
    await updateProfile(formData);
    setStatus('Profile updated successfully');
  }

  function handlePhotoChange() {
    const nextPhoto = window.prompt('Paste a JPG, PNG, or WEBP image URL', formData.profilePicture || user?.profilePicture || '');
    if (nextPhoto !== null) {
      setFormData((current) => ({ ...current, profilePicture: nextPhoto.trim() }));
    }
  }

  return (
    <section>
      <div className="screen-title">
        <div>
          <h1>My Profile</h1>
          <p>Manage your personal information and travel preferences.</p>
        </div>
      </div>

      <div className="tabs-row inline-tabs">
        {['Personal Info', 'Travel Preferences', 'Passport Info', 'Documents'].map((tab, index) => (
          <button className={index === 0 ? 'tab active' : 'tab'} type="button" key={tab}>{tab}</button>
        ))}
      </div>

      <form className="profile-grid" onSubmit={handleSubmit}>
        <div className="profile-main">
          <article className="builder-card">
            <h2>Personal Information</h2>
            <div className="profile-info-grid">
              <div className="avatar-editor">
                <img src={formData.profilePicture || user?.profilePicture || 'https://images.unsplash.com/photo-1500648767791-00dcc994a43e?auto=format&fit=crop&w=240&q=80'} alt="Profile" />
                <button className="secondary-button" type="button" onClick={handlePhotoChange}><Camera size={16} /> Change Photo</button>
                <small>JPG, PNG or WEBP. Max size 2MB.</small>
              </div>
              <div className="form-row">
                <label>Full Name<input name="fullName" value={formData.fullName || ''} onChange={updateField} /></label>
                <label>Email Address<input name="email" value={formData.email || ''} disabled /></label>
                <label>Phone Number<input name="phoneNumber" value={formData.phoneNumber || ''} onChange={updateField} placeholder="+254 700 000 000" /></label>
                <label>Date of Birth<input name="dateOfBirth" type="date" value={formData.dateOfBirth || ''} onChange={updateField} /></label>
                <label>Nationality<input name="nationality" value={formData.nationality || ''} onChange={updateField} placeholder="Kenyan" /></label>
                <label>Gender<select name="gender" value={formData.gender || ''} onChange={updateField}><option value="">Select</option><option>Female</option><option>Male</option><option>Prefer not to say</option></select></label>
              </div>
            </div>
          </article>

          <article className="builder-card">
            <h2>About You</h2>
            <label>Bio<textarea name="bio" value={formData.bio || ''} onChange={updateField} /></label>
            <div className="form-row">
              <label>Home Town / City<input name="homeTown" value={formData.homeTown || ''} onChange={updateField} placeholder="Nairobi, Kenya" /></label>
              <label>Language<select name="language" value={formData.language || ''} onChange={updateField}><option>English</option><option>Swahili</option><option>French</option><option>Spanish</option><option>German</option><option>Arabic</option></select></label>
              <label>Profile Photo URL<input name="profilePicture" value={formData.profilePicture || ''} onChange={updateField} placeholder="https://..." /></label>
            </div>
            <div className="form-actions"><button type="submit"><Save size={18} /> Save Changes</button></div>
            {status && <p className="success-text">{status}</p>}
          </article>
        </div>

        <aside className="profile-side">
          <SidePanel icon={IdCard} title="Passport Information" items={['Passport Number: A12345678', 'Date of Issue: Jan 10, 2023', 'Date of Expiry: Jan 10, 2033']} />
          <article className="side-card">
            <h2><Globe2 size={20} /> Preferred Travel Style</h2>
            <div className="chip-grid">{travelStyles.map((style, index) => <span className={index % 2 === 0 ? 'choice-chip selected' : 'choice-chip'} key={style}>{style}</span>)}</div>
          </article>
          <SidePanel icon={Plane} title="Preferred Airlines" items={['Malaysia Airlines', 'AirAsia', 'Emirates', 'Singapore Airlines']} />
          <SidePanel icon={Hotel} title="Preferred Hotels" items={['Marriott', 'Hilton', 'Hyatt', 'IHG Hotels & Resorts']} />
        </aside>
      </form>
    </section>
  );
}

function SidePanel({ icon: Icon, title, items }) {
  return (
    <article className="side-card">
      <h2><Icon size={20} /> {title}</h2>
      <div className="compact-list">{items.map((item) => <span key={item}>{item}</span>)}</div>
    </article>
  );
}
