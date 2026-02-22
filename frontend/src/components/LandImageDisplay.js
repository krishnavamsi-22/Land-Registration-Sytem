import React, { useState, useEffect } from 'react';
import './LandImageDisplay.css';

const LandImageDisplay = ({ landId }) => {
  const [images, setImages] = useState([]);
  const [loading, setLoading] = useState(true);
  const [lightboxOpen, setLightboxOpen] = useState(false);
  const [currentImageIndex, setCurrentImageIndex] = useState(0);

  useEffect(() => {
    const fetchImages = async () => {
      try {
        const response = await fetch(`http://localhost:5000/land-images/${landId}`);
        if (response.ok) {
          const data = await response.json();
          setImages(data.images || []);
        }
      } catch (error) {
        console.error('Failed to load land images:', error);
      } finally {
        setLoading(false);
      }
    };

    if (landId) {
      fetchImages();
    }
  }, [landId]);

  const openLightbox = (index) => {
    setCurrentImageIndex(index);
    setLightboxOpen(true);
  };

  const closeLightbox = () => {
    setLightboxOpen(false);
  };

  const goToPrevious = () => {
    setCurrentImageIndex((prev) => (prev === 0 ? images.length - 1 : prev - 1));
  };

  const goToNext = () => {
    setCurrentImageIndex((prev) => (prev === images.length - 1 ? 0 : prev + 1));
  };

  const handleKeyDown = (e) => {
    if (e.key === 'ArrowLeft') goToPrevious();
    if (e.key === 'ArrowRight') goToNext();
    if (e.key === 'Escape') closeLightbox();
  };

  useEffect(() => {
    if (lightboxOpen) {
      window.addEventListener('keydown', handleKeyDown);
      return () => window.removeEventListener('keydown', handleKeyDown);
    }
  }, [lightboxOpen, currentImageIndex]);

  if (loading) return null;
  if (images.length === 0) return null;

  return (
    <>
      <div className="land-images-container">
        <div className="land-images-grid">
          {images.map((image, index) => (
            <img
              key={index}
              src={`http://localhost:5000${image.image_url}`}
              alt={`Land ${landId} - ${index + 1}`}
              className="land-thumbnail"
              onClick={() => openLightbox(index)}
              title="Click to view full size"
            />
          ))}
        </div>
      </div>

      {lightboxOpen && (
        <div className="lightbox-overlay" onClick={closeLightbox}>
          <div className="lightbox-content" onClick={(e) => e.stopPropagation()}>
            <button className="lightbox-close" onClick={closeLightbox}>
              ✕
            </button>
            
            <button 
              className="lightbox-arrow lightbox-arrow-left" 
              onClick={(e) => { e.stopPropagation(); goToPrevious(); }}
            >
              ‹
            </button>
            
            <img
              src={`http://localhost:5000${images[currentImageIndex].image_url}`}
              alt={`Land ${landId} - ${currentImageIndex + 1}`}
              className="lightbox-image"
            />
            
            <button 
              className="lightbox-arrow lightbox-arrow-right" 
              onClick={(e) => { e.stopPropagation(); goToNext(); }}
            >
              ›
            </button>
            
            <div className="lightbox-counter">
              {currentImageIndex + 1} / {images.length}
            </div>
          </div>
        </div>
      )}
    </>
  );
};

export default LandImageDisplay;
