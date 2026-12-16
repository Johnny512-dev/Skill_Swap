import {Component} from 'react';
export default class ErrorBoundary extends Component {
 state={failed:false}; static getDerivedStateFromError(){return {failed:true};}
 componentDidCatch(error){console.error('SkillSwap rendering error',error);}
 render(){return this.state.failed?<main className="min-h-screen grid place-items-center p-6"><section className="card p-8 max-w-md space-y-4" role="alert"><h1 className="text-2xl font-bold">Something went wrong</h1><p className="text-sm">Your workspace encountered an unexpected error. Reload the page to try again.</p><button className="btn-primary" onClick={()=>window.location.reload()}>Reload workspace</button><a className="btn-secondary ml-2" href="/">Home</a></section></main>:this.props.children;}
}
