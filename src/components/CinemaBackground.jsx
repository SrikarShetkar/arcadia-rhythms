
import "./CinemaBackground.css";

const scenes = [
  "/movie_stills/a.jpeg",
  "/movie_stills/b.jpeg",
  "/movie_stills/c.jpeg",
  "/movie_stills/chitti-babu.jpeg",
  "/movie_stills/d.jpeg",
  "/movie_stills/e.jpeg",
  "/movie_stills/f.jpeg",
  "/movie_stills/g.jpeg",
  "/movie_stills/h.jpeg",
  "/movie_stills/i.jpeg",
  "/movie_stills/j.jpeg",
  "/movie_stills/k.jpeg",
  "/movie_stills/l.jpeg",
  "/movie_stills/m.jpeg",
  "/movie_stills/n.jpeg",
  "/movie_stills/o.jpeg",
  "/movie_stills/p.jpeg",
  "/movie_stills/q.jpeg",
  "/movie_stills/r.jpeg",
  "/movie_stills/rama-lakshmi.jpeg",
];

const posterWall = Array.from(
  { length: 60 },
  (_, index) => scenes[index % scenes.length]
);

export default function CinemaBackground() {
  return (
    <div className="cinema-background" aria-hidden="true">
      <div className="cinema-wall">
        {posterWall.map((scene, index) => (
          <div className="cinema-tile" key={`${scene}-${index}`}>
            <img
              src={scene}
              alt=""
              loading={index < 20 ? "eager" : "lazy"}
            />
          </div>
        ))}
      </div>

      <div className="cinema-overlay" />
    </div>
  );
}

