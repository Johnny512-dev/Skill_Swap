// Build active-recall practice from the user's own flashcards. No generated facts.
export function buildQuiz(cards,limit=10,random=Math.random){
  const unique=cards.filter(c=>typeof c.front==='string'&&c.front.trim()&&typeof c.back==='string'&&c.back.trim());
  const shuffle=values=>{const a=[...values];for(let i=a.length-1;i>0;i--){const j=Math.floor(random()*(i+1));[a[i],a[j]]=[a[j],a[i]];}return a;};
  return shuffle(unique).slice(0,limit).map(c=>{
    const alternatives=[...new Set(unique.filter(x=>x.id!==c.id&&x.back.trim()!==c.back.trim()).map(x=>x.back.trim()))];
    const choices=alternatives.length>=3?shuffle([c.back.trim(),...shuffle(alternatives).slice(0,3)]):[];
    return {id:c.id,question:c.front,answer:c.back.trim(),choices};
  });
}
