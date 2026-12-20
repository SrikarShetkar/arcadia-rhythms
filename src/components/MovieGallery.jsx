
import "./MovieGallery.css";

const images = [
  { src: "/chitti-babu.jpeg", title: "Chitti Babu" },
  { src: "/rama-lakshmi.jpeg", title: "Rama Lakshmi" },
  { src: "/village-scene.jpeg", title: "Rangasthalam Village" },
  { src: "/dance-scene.jpeg", title: "Celebration" },
  { src: "/movie-poster.jpeg", title: "Rangasthalam" },
  { src: "/rangasthalam-gallery.jpeg", title: "Movie Memories" },
];s

export default function MovieGallery() {
  return (
    <section className="movie-gallery" id="gallery">
      <div className="gallery-heading">
        <p>EXPERIENCE THE MAGIC</p>
        <h2>RANGASTHALAM</h2>
        <span>Every frame tells a story.</span>
      </div>

      <div className="gallery-grid">
        {images.map((image, index) => (
          <div className="gallery-card" key={index}>
            <img src={image.src} alt={image.title} />
            <div className="gallery-overlay">
              <h3>{image.title}</h3>
            </div>
          </div>
        ))}
      </div>
    </section>
  );
}
