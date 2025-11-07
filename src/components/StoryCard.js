//StoryCard.js
export default function StoryCard(story) {
    // Safe data extraction dengan fallback values
    const storyName = story.name || 'Untitled Story';
    const storyDescription = story.description || 'No description available.';
    const photoUrl = story.photoUrl || '/src/assets/placeholder-image.jpg';
    const createdAt = story.createdAt || new Date().toISOString();
    
    // Safe date formatting
    let formattedDate;
    try {
        formattedDate = new Date(createdAt).toLocaleDateString('id-ID', {
            year: 'numeric',
            month: 'long',
            day: 'numeric'
        });
    } catch (error) {
        console.warn('Date formatting error:', error);
        formattedDate = 'Unknown date';
    }
    
    // Safe coordinate handling
    const hasValidCoordinates = story.lat && story.lon && 
                               !isNaN(parseFloat(story.lat)) && 
                               !isNaN(parseFloat(story.lon));
    
    const locationText = hasValidCoordinates ? 
        `${parseFloat(story.lat).toFixed(4)}, ${parseFloat(story.lon).toFixed(4)}` : 
        'Location not specified';
    
    return `
        <article class="story-card" data-id="${story.id}" tabindex="0" role="article" aria-labelledby="story-title-${story.id}" aria-describedby="story-desc-${story.id}">
            <div class="story-image">
                <img 
                    src="${photoUrl}" 
                    alt="${escapeHtml(storyName)} - ${escapeHtml(storyDescription.substring(0, 100))}${storyDescription.length > 100 ? '...' : ''}" 
                    loading="lazy" 
                    decoding="async"
                    onerror="this.src='/src/assets/placeholder-image.jpg'"
                />
            </div>
            <div class="story-content">
                <h3 class="story-title" id="story-title-${story.id}">
                    ${escapeHtml(storyName)}
                </h3>
                <p class="story-description" id="story-desc-${story.id}">
                    ${escapeHtml(storyDescription)}
                </p>
                <div class="story-meta">
                    <div class="story-location">
                        <span aria-hidden="true">📍</span>
                        <strong>Location:</strong> 
                        <span class="location-coordinates">${locationText}</span>
                    </div>
                    <div class="story-date">
                        <span aria-hidden="true">📅</span>
                        <strong>Date:</strong> 
                        <time datetime="${createdAt}">${formattedDate}</time>
                    </div>
                </div>
                <button 
                    class="btn-view-detail" 
                    data-id="${story.id}" 
                    aria-label="View details about ${escapeHtml(storyName)}"
                    aria-describedby="story-title-${story.id}"
                >
                    View Details
                    <span aria-hidden="true">→</span>
                </button>
            </div>
        </article>
    `;
}

// Utility function untuk escape HTML
function escapeHtml(unsafe) {
    if (typeof unsafe !== 'string') return '';
    return unsafe
        .replace(/&/g, "&amp;")
        .replace(/</g, "&lt;")
        .replace(/>/g, "&gt;")
        .replace(/"/g, "&quot;")
        .replace(/'/g, "&#039;");
}