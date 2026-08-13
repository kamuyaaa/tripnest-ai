import { useCallback, useEffect, useRef, useState } from 'react';
import Cropper from 'react-easy-crop';
import { Camera, Check, Globe2, Hotel, IdCard, Plane, Save, X } from 'lucide-react';
import { useAuth } from '../context/AuthContext.jsx';

const travelStyles = ['Adventure', 'Relaxation', 'Cultural', 'Luxury', 'Budget', 'Solo Travel'];

export default function Profile() {
  const { user, updateProfile } = useAuth();
  const [formData, setFormData] = useState({});
  const [status, setStatus] = useState('');
  const [selectedImage, setSelectedImage] = useState('');
  const [crop, setCrop] = useState({ x: 0, y: 0 });
  const [zoom, setZoom] = useState(1);
  const [croppedPixels, setCroppedPixels] = useState(null);
  const fileInputRef = useRef(null);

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

  function handlePhotoChange(event) {
    const file = event.target.files?.[0];
    if (!file) return;

    if (!['image/jpeg', 'image/png', 'image/webp'].includes(file.type)) {
      setStatus('Choose a JPG, PNG, or WEBP image.');
      return;
    }

    if (file.size > 2 * 1024 * 1024) {
      setStatus('Choose an image smaller than 2MB.');
      return;
    }

    const reader = new FileReader();
    reader.onload = () => {
      setSelectedImage(String(reader.result));
      setStatus('');
    };
    reader.readAsDataURL(file);
  }

  const onCropComplete = useCallback((_area, areaPixels) => {
    setCroppedPixels(areaPixels);
  }, []);

  async function confirmCrop() {
    const cropped = await getCroppedImage(selectedImage, croppedPixels);
    setFormData((current) => ({ ...current, profilePicture: cropped }));
    setSelectedImage('');
    setZoom(1);
    if (fileInputRef.current) fileInputRef.current.value = '';
  }

  return (
    <section className="profile-page futuristic-page">
      <header className="profile-overview">
        <div className="profile-overview-avatar">{formData.profilePicture || user?.profilePicture ? <img src={formData.profilePicture || user?.profilePicture} alt="Profile" /> : <span>{(user?.fullName || 'U').slice(0, 1).toUpperCase()}</span>}</div>
        <div><span>MY PROFILE</span><h1>{formData.fullName || 'Your profile'}</h1><p>Keep your details and travel preferences up to date.</p></div>
        <div className="profile-overview-status"><i /> Profile active</div>
      </header>

      <form className="profile-grid" onSubmit={handleSubmit}>
        <div className="profile-main">
          <article className="builder-card profile-surface">
            <h2>Personal Information</h2>
            <div className="profile-info-grid">
              <div className="avatar-editor">
                {formData.profilePicture || user?.profilePicture ? <img src={formData.profilePicture || user?.profilePicture} alt="Profile" /> : <div className="profile-photo-placeholder">{(user?.fullName || 'U').slice(0, 1).toUpperCase()}</div>}
                <input ref={fileInputRef} className="visually-hidden" type="file" accept="image/jpeg,image/png,image/webp" onChange={handlePhotoChange} />
                <button className="secondary-button" type="button" onClick={() => fileInputRef.current?.click()}><Camera size={16} /> Change Photo</button>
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

          <article className="builder-card profile-surface">
            <h2>About You</h2>
            <label>Bio<textarea name="bio" value={formData.bio || ''} onChange={updateField} /></label>
            <div className="form-row">
              <label>Home Town / City<input name="homeTown" value={formData.homeTown || ''} onChange={updateField} placeholder="Nairobi, Kenya" /></label>
              <label>Language<select name="language" value={formData.language || ''} onChange={updateField}><option>English</option><option>Swahili</option><option>French</option><option>Spanish</option><option>German</option><option>Arabic</option></select></label>
            </div>
            <div className="form-actions"><button type="submit"><Save size={18} /> Save Changes</button></div>
            {status && <p className="success-text">{status}</p>}
          </article>
        </div>

        <aside className="profile-side">
          <SidePanel icon={IdCard} title="Passport Information" items={['Passport Number: A12345678', 'Date of Issue: Jan 10, 2023', 'Date of Expiry: Jan 10, 2033']} />
          <article className="side-card profile-surface">
            <h2><Globe2 size={20} /> Preferred Travel Style</h2>
            <div className="chip-grid">{(user?.travelPreferences?.styles || []).length ? user.travelPreferences.styles.map((style) => <span className="choice-chip selected" key={style}>{style}</span>) : <span className="status-text">No styles selected yet.</span>}</div>
          </article>
          <SidePanel icon={Plane} title="Preferred Airlines" items={user?.travelPreferences?.preferredAirlines || []} />
          <SidePanel icon={Hotel} title="Preferred Hotels" items={user?.travelPreferences?.preferredHotels || []} />
        </aside>
      </form>

      {selectedImage && (
        <div className="crop-page" role="dialog" aria-modal="true">
          <div className="crop-topbar">
            <button className="secondary-button" type="button" onClick={() => setSelectedImage('')}><X size={18} /> Cancel</button>
            <h2>Crop Profile Photo</h2>
            <button type="button" onClick={confirmCrop}><Check size={18} /> Done</button>
          </div>
          <div className="crop-stage">
            <Cropper image={selectedImage} crop={crop} zoom={zoom} aspect={1} cropShape="round" onCropChange={setCrop} onZoomChange={setZoom} onCropComplete={onCropComplete} />
          </div>
          <label className="zoom-control">Zoom<input type="range" min="1" max="3" step="0.1" value={zoom} onChange={(event) => setZoom(Number(event.target.value))} /></label>
        </div>
      )}
    </section>
  );
}

function SidePanel({ icon: Icon, title, items }) {
  return (
    <article className="side-card profile-surface">
      <h2><Icon size={20} /> {title}</h2>
      <div className="compact-list">{items.length ? items.map((item) => <span key={item}>{item}</span>) : <span>No preferences selected yet.</span>}</div>
    </article>
  );
}

function getCroppedImage(imageSrc, pixelCrop) {
  return new Promise((resolve, reject) => {
    const image = new Image();
    image.onload = () => {
      const canvas = document.createElement('canvas');
      canvas.width = pixelCrop.width;
      canvas.height = pixelCrop.height;
      const context = canvas.getContext('2d');
      context.drawImage(image, pixelCrop.x, pixelCrop.y, pixelCrop.width, pixelCrop.height, 0, 0, pixelCrop.width, pixelCrop.height);
      resolve(canvas.toDataURL('image/jpeg', 0.9));
    };
    image.onerror = reject;
    image.src = imageSrc;
  });
}
