
import React, { useState, useEffect } from 'react';
import { 
  Briefcase, 
  User as UserIcon, 
  MapPin, 
  Globe, 
  Search, 
  PlusCircle, 
  LayoutDashboard,
  LogOut,
  Bell,
  MessageSquare,
  Zap,
  Star,
  ShieldCheck,
  CreditCard
} from 'lucide-react';
import { Job, JobType, JobStatus, User, UserRole, Bid } from './types';
import { getJobMatchScore } from './services/geminiService';

// --- Mock Data ---
const MOCK_USER: User = {
  id: 'worker_1',
  name: 'Juan Dela Cruz',
  role: UserRole.WORKER,
  skills: ['React', 'TypeScript', 'Logo Design', 'Plumbing'],
  bio: 'Experienced full-stack developer and part-time maintenance expert in Lapu-Lapu City.',
  rating: 4.8,
  avatar: 'https://picsum.photos/seed/juan/200/200',
  location: 'Mactan, Lapu-Lapu City'
};

const MOCK_EMPLOYER: User = {
  id: 'employer_1',
  name: 'Maria Santos',
  role: UserRole.EMPLOYER,
  skills: [],
  bio: 'Small business owner in Cebu needing digital and physical assistance.',
  rating: 5.0,
  avatar: 'https://picsum.photos/seed/maria/200/200'
};

const INITIAL_JOBS: Job[] = [
  {
    id: 'job_1',
    employerId: 'employer_1',
    title: 'Modern Logo Design for Cafe',
    description: 'Looking for a minimalist logo for my new coffee shop in Cebu. Needs to be vector format.',
    type: JobType.DIGITAL,
    budget: 2500,
    skillsRequired: ['Graphic Design', 'Logo Design', 'Illustrator'],
    status: JobStatus.OPEN,
    createdAt: new Date().toISOString()
  },
  {
    id: 'job_2',
    employerId: 'employer_2',
    title: 'Aircon Cleaning - 3 Units',
    description: 'Need general cleaning for 3 split-type aircon units in Mactan New Town.',
    type: JobType.PHYSICAL,
    budget: 4500,
    skillsRequired: ['Aircon Maintenance', 'Cleaning'],
    status: JobStatus.OPEN,
    location: 'Mactan, Lapu-Lapu City',
    createdAt: new Date().toISOString()
  },
  {
    id: 'job_3',
    employerId: 'employer_1',
    title: 'Fix Leaking Sink in Kitchen',
    description: 'The main kitchen sink is leaking heavily from the pipe below. Need someone ASAP.',
    type: JobType.PHYSICAL,
    budget: 1200,
    skillsRequired: ['Plumbing'],
    status: JobStatus.OPEN,
    location: 'Basak, Lapu-Lapu City',
    createdAt: new Date(Date.now() - 86400000).toISOString()
  },
  {
    id: 'job_4',
    employerId: 'employer_3',
    title: 'Virtual Assistant for Data Entry',
    description: 'Need help encoding receipts into an Excel sheet. 10 hours work total.',
    type: JobType.DIGITAL,
    budget: 3000,
    skillsRequired: ['Data Entry', 'Excel'],
    status: JobStatus.OPEN,
    createdAt: new Date(Date.now() - 172800000).toISOString()
  }
];

// --- Sub-components ---

const JobCard: React.FC<{ job: Job; onBid: (jobId: string) => void }> = ({ job, onBid }) => {
  return (
    <div className="bg-white rounded-xl shadow-sm border border-slate-200 overflow-hidden hover:shadow-md transition-shadow">
      <div className="p-5">
        <div className="flex justify-between items-start mb-3">
          <h3 className="text-lg font-semibold text-slate-800 line-clamp-1">{job.title}</h3>
          {job.matchScore !== undefined && (
            <div className="flex items-center space-x-1 bg-emerald-50 text-emerald-700 px-2 py-1 rounded-full text-xs font-bold border border-emerald-100">
              <Zap size={12} className="fill-emerald-700" />
              <span>{job.matchScore}% Match</span>
            </div>
          )}
        </div>
        
        <p className="text-slate-600 text-sm mb-4 line-clamp-2 h-10">
          {job.description}
        </p>
        
        <div className="flex flex-wrap gap-2 mb-4">
          {job.skillsRequired.slice(0, 3).map(skill => (
            <span key={skill} className="bg-slate-100 text-slate-600 px-2 py-1 rounded-md text-[10px] font-medium uppercase tracking-wider">
              {skill}
            </span>
          ))}
          {job.skillsRequired.length > 3 && (
            <span className="text-slate-400 text-[10px] font-medium">+{job.skillsRequired.length - 3} more</span>
          )}
        </div>

        <div className="flex items-center justify-between mt-2 pt-4 border-t border-slate-50">
          <div className="flex flex-col">
            <span className="text-xs text-slate-400 uppercase font-semibold">Budget</span>
            <span className="text-emerald-600 font-bold">₱{job.budget.toLocaleString()}</span>
          </div>
          <div className="flex items-center text-slate-500 text-xs">
            {job.type === JobType.DIGITAL ? (
              <><Globe size={14} className="mr-1" /> Digital</>
            ) : (
              <><MapPin size={14} className="mr-1" /> {job.location?.split(',')[0]}</>
            )}
          </div>
        </div>
      </div>
      <button 
        onClick={() => onBid(job.id)}
        className="w-full bg-slate-50 hover:bg-emerald-600 hover:text-white transition-colors text-emerald-600 font-bold py-3 text-sm flex items-center justify-center border-t border-slate-100"
      >
        Place a Bid
      </button>
    </div>
  );
};

// --- Main App ---

export default function App() {
  const [activeTab, setActiveTab] = useState<'browse' | 'dashboard' | 'profile'>('browse');
  const [currentUser, setCurrentUser] = useState<User>(MOCK_USER);
  const [jobs, setJobs] = useState<Job[]>(INITIAL_JOBS);
  const [isMatching, setIsMatching] = useState(false);
  const [searchTerm, setSearchTerm] = useState('');
  const [showBidModal, setShowBidModal] = useState<string | null>(null);
  const [bids, setBids] = useState<Bid[]>([]);
  const [filterType, setFilterType] = useState<JobType | 'ALL'>('ALL');

  // AI Matching Logic
  const runAiMatching = async () => {
    setIsMatching(true);
    const results = await getJobMatchScore(currentUser, jobs);
    const updatedJobs = jobs.map(job => {
      const match = results.find(r => r.jobId === job.id);
      return { ...job, matchScore: match ? match.score : 0 };
    });
    // Sort by match score
    setJobs(updatedJobs.sort((a, b) => (b.matchScore || 0) - (a.matchScore || 0)));
    setIsMatching(false);
  };

  useEffect(() => {
    // Auto-run AI matching on mount for the worker
    if (currentUser.role === UserRole.WORKER) {
      runAiMatching();
    }
  }, []);

  const handlePlaceBid = (jobId: string, amount: number, message: string) => {
    const newBid: Bid = {
      id: Math.random().toString(36).substr(2, 9),
      jobId,
      workerId: currentUser.id,
      amount,
      message,
      createdAt: new Date().toISOString()
    };
    setBids([...bids, newBid]);
    setShowBidModal(null);
    alert("Bid placed successfully! Escrow funds will be requested upon acceptance.");
  };

  const filteredJobs = jobs.filter(job => {
    const matchesSearch = job.title.toLowerCase().includes(searchTerm.toLowerCase()) || 
                          job.description.toLowerCase().includes(searchTerm.toLowerCase());
    const matchesType = filterType === 'ALL' || job.type === filterType;
    return matchesSearch && matchesType;
  });

  return (
    <div className="min-h-screen bg-slate-50 pb-24 lg:pb-0">
      {/* Top Navbar */}
      <header className="sticky top-0 z-40 bg-white border-b border-slate-200">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex justify-between items-center h-16">
            <div className="flex items-center space-x-2">
              <div className="bg-emerald-600 p-2 rounded-lg">
                <Briefcase className="text-white" size={24} />
              </div>
              <span className="text-xl font-bold bg-clip-text text-transparent bg-gradient-to-r from-emerald-600 to-blue-600">
                WorkWise
              </span>
            </div>
            <div className="flex items-center space-x-4">
              <button className="text-slate-400 hover:text-emerald-600 transition-colors">
                <Bell size={22} />
              </button>
              <button className="text-slate-400 hover:text-emerald-600 transition-colors">
                <MessageSquare size={22} />
              </button>
              <div className="h-8 w-8 rounded-full bg-slate-200 overflow-hidden border border-slate-300">
                <img src={currentUser.avatar} alt="Profile" className="h-full w-full object-cover" />
              </div>
            </div>
          </div>
        </div>
      </header>

      <main className="max-w-7xl mx-auto px-4 py-6 sm:px-6 lg:px-8">
        {activeTab === 'browse' && (
          <div className="space-y-6">
            {/* Search & AI Header */}
            <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
              <div className="flex-1 space-y-2">
                <h1 className="text-2xl font-bold text-slate-900">Discover Opportunities</h1>
                <div className="relative group">
                  <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400 group-focus-within:text-emerald-600 transition-colors" size={18} />
                  <input 
                    type="text" 
                    placeholder="Search digital or physical gigs in Mactan..." 
                    value={searchTerm}
                    onChange={(e) => setSearchTerm(e.target.value)}
                    className="w-full pl-10 pr-4 py-3 bg-white border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-emerald-500/20 focus:border-emerald-500 transition-all shadow-sm"
                  />
                </div>
              </div>
              <div className="flex gap-2">
                <button 
                  onClick={() => setFilterType('ALL')}
                  className={`px-4 py-2 rounded-lg text-sm font-medium transition-all ${filterType === 'ALL' ? 'bg-emerald-600 text-white shadow-md' : 'bg-white text-slate-600 border border-slate-200 hover:border-emerald-200'}`}
                >
                  All Gigs
                </button>
                <button 
                  onClick={() => setFilterType(JobType.DIGITAL)}
                  className={`px-4 py-2 rounded-lg text-sm font-medium transition-all ${filterType === JobType.DIGITAL ? 'bg-emerald-600 text-white shadow-md' : 'bg-white text-slate-600 border border-slate-200 hover:border-emerald-200'}`}
                >
                  Digital
                </button>
                <button 
                  onClick={() => setFilterType(JobType.PHYSICAL)}
                  className={`px-4 py-2 rounded-lg text-sm font-medium transition-all ${filterType === JobType.PHYSICAL ? 'bg-emerald-600 text-white shadow-md' : 'bg-white text-slate-600 border border-slate-200 hover:border-emerald-200'}`}
                >
                  Physical
                </button>
              </div>
            </div>

            {/* AI Call to Action */}
            <div className="bg-gradient-to-r from-blue-600 to-emerald-600 rounded-2xl p-6 text-white shadow-xl relative overflow-hidden">
              <div className="relative z-10 flex flex-col md:flex-row justify-between items-center gap-6">
                <div>
                  <h2 className="text-xl font-bold mb-1 flex items-center">
                    <Zap className="mr-2 fill-yellow-400 text-yellow-400" size={20} />
                    AI Skill Matching
                  </h2>
                  <p className="text-blue-100 max-w-lg">
                    We've analyzed your skills in {currentUser.skills.join(', ')} to find the best paying gigs for you in the Philippines.
                  </p>
                </div>
                <button 
                  disabled={isMatching}
                  onClick={runAiMatching}
                  className="bg-white text-emerald-700 px-6 py-3 rounded-xl font-bold hover:bg-blue-50 transition-colors shadow-lg disabled:opacity-70 whitespace-nowrap"
                >
                  {isMatching ? 'Calculating...' : 'Recalculate Matches'}
                </button>
              </div>
              {/* Decorative backgrounds */}
              <div className="absolute top-0 right-0 -translate-y-1/2 translate-x-1/2 w-64 h-64 bg-white/10 rounded-full blur-3xl"></div>
              <div className="absolute bottom-0 left-0 translate-y-1/2 -translate-x-1/2 w-48 h-48 bg-emerald-400/20 rounded-full blur-3xl"></div>
            </div>

            {/* Jobs Grid */}
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6">
              {filteredJobs.length > 0 ? (
                filteredJobs.map(job => (
                  <JobCard key={job.id} job={job} onBid={(id) => setShowBidModal(id)} />
                ))
              ) : (
                <div className="col-span-full py-20 text-center bg-white rounded-2xl border border-dashed border-slate-300">
                  <Briefcase size={48} className="mx-auto text-slate-300 mb-4" />
                  <h3 className="text-lg font-medium text-slate-600">No gigs found</h3>
                  <p className="text-slate-400">Try adjusting your search or filters.</p>
                </div>
              )}
            </div>
          </div>
        )}

        {activeTab === 'dashboard' && (
          <div className="space-y-8">
            <h1 className="text-2xl font-bold text-slate-900">Your Activity</h1>
            
            <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
              <div className="bg-white p-6 rounded-2xl shadow-sm border border-slate-200">
                <div className="flex items-center justify-between mb-4">
                  <div className="bg-emerald-100 p-2 rounded-lg text-emerald-600">
                    <Zap size={20} />
                  </div>
                  <span className="text-xs font-bold text-slate-400 uppercase tracking-wider">Earnings</span>
                </div>
                <div className="text-3xl font-bold text-slate-900">₱12,500</div>
                <p className="text-xs text-emerald-600 font-medium mt-1">+12% from last month</p>
              </div>
              <div className="bg-white p-6 rounded-2xl shadow-sm border border-slate-200">
                <div className="flex items-center justify-between mb-4">
                  <div className="bg-blue-100 p-2 rounded-lg text-blue-600">
                    <Briefcase size={20} />
                  </div>
                  <span className="text-xs font-bold text-slate-400 uppercase tracking-wider">Active Gigs</span>
                </div>
                <div className="text-3xl font-bold text-slate-900">3</div>
                <p className="text-xs text-blue-600 font-medium mt-1">2 Digital, 1 Physical</p>
              </div>
              <div className="bg-white p-6 rounded-2xl shadow-sm border border-slate-200">
                <div className="flex items-center justify-between mb-4">
                  <div className="bg-amber-100 p-2 rounded-lg text-amber-600">
                    <ShieldCheck size={20} />
                  </div>
                  <span className="text-xs font-bold text-slate-400 uppercase tracking-wider">In Escrow</span>
                </div>
                <div className="text-3xl font-bold text-slate-900">₱4,200</div>
                <p className="text-xs text-amber-600 font-medium mt-1">Protected by WorkWise</p>
              </div>
            </div>

            <section>
              <h2 className="text-lg font-bold text-slate-800 mb-4">Recent Bids</h2>
              <div className="bg-white rounded-2xl border border-slate-200 overflow-hidden shadow-sm">
                <table className="w-full text-left">
                  <thead className="bg-slate-50 border-b border-slate-200">
                    <tr>
                      <th className="px-6 py-4 text-xs font-bold text-slate-400 uppercase">Project</th>
                      <th className="px-6 py-4 text-xs font-bold text-slate-400 uppercase">Bid Amount</th>
                      <th className="px-6 py-4 text-xs font-bold text-slate-400 uppercase">Status</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {bids.map(bid => {
                      const job = jobs.find(j => j.id === bid.jobId);
                      return (
                        <tr key={bid.id} className="hover:bg-slate-50 transition-colors">
                          <td className="px-6 py-4">
                            <span className="font-semibold text-slate-800 block">{job?.title}</span>
                            <span className="text-xs text-slate-400 uppercase">{job?.type}</span>
                          </td>
                          <td className="px-6 py-4 font-bold text-emerald-600">₱{bid.amount.toLocaleString()}</td>
                          <td className="px-6 py-4">
                            <span className="bg-blue-50 text-blue-600 px-3 py-1 rounded-full text-xs font-bold">Pending</span>
                          </td>
                        </tr>
                      );
                    })}
                    {bids.length === 0 && (
                      <tr>
                        <td colSpan={3} className="px-6 py-10 text-center text-slate-400 italic">No recent bids placed</td>
                      </tr>
                    )}
                  </tbody>
                </table>
              </div>
            </section>
          </div>
        )}

        {activeTab === 'profile' && (
          <div className="max-w-3xl mx-auto space-y-6">
             <div className="bg-white rounded-3xl overflow-hidden shadow-sm border border-slate-200">
                <div className="h-32 bg-gradient-to-r from-emerald-600 to-blue-600"></div>
                <div className="px-8 pb-8">
                  <div className="relative -mt-12 mb-4">
                    <img 
                      src={currentUser.avatar} 
                      className="h-24 w-24 rounded-2xl border-4 border-white shadow-lg object-cover bg-slate-100" 
                      alt="Avatar"
                    />
                  </div>
                  <div className="flex justify-between items-start">
                    <div>
                      <h1 className="text-2xl font-bold text-slate-900">{currentUser.name}</h1>
                      <div className="flex items-center text-slate-500 mt-1">
                        <MapPin size={16} className="mr-1" />
                        <span className="text-sm font-medium">{currentUser.location}</span>
                      </div>
                    </div>
                    <div className="flex flex-col items-end">
                      <div className="flex items-center text-amber-500 font-bold bg-amber-50 px-3 py-1 rounded-lg border border-amber-100">
                        <Star size={18} className="mr-1 fill-amber-500" />
                        {currentUser.rating}
                      </div>
                      <span className="text-xs text-slate-400 mt-1 uppercase font-bold tracking-widest">Verified Expert</span>
                    </div>
                  </div>
                  
                  <div className="mt-8 space-y-6">
                    <div>
                      <h3 className="text-sm font-bold text-slate-400 uppercase tracking-widest mb-2">About Me</h3>
                      <p className="text-slate-600 leading-relaxed">{currentUser.bio}</p>
                    </div>
                    
                    <div>
                      <h3 className="text-sm font-bold text-slate-400 uppercase tracking-widest mb-3">Expertise</h3>
                      <div className="flex flex-wrap gap-2">
                        {currentUser.skills.map(skill => (
                          <span key={skill} className="bg-emerald-50 text-emerald-700 px-4 py-2 rounded-xl text-sm font-semibold border border-emerald-100">
                            {skill}
                          </span>
                        ))}
                        <button className="bg-slate-50 text-slate-400 p-2 rounded-xl hover:bg-slate-100 transition-colors border border-slate-200">
                          <PlusCircle size={20} />
                        </button>
                      </div>
                    </div>

                    <div className="pt-6 border-t border-slate-100 flex gap-4">
                      <button className="flex-1 bg-emerald-600 text-white font-bold py-3 rounded-xl shadow-lg shadow-emerald-600/20 hover:bg-emerald-700 transition-colors">
                        Edit Profile
                      </button>
                      <button className="px-6 py-3 border border-slate-200 text-slate-600 rounded-xl font-bold hover:bg-slate-50 transition-colors">
                        Settings
                      </button>
                    </div>
                  </div>
                </div>
             </div>

             <div className="bg-white p-6 rounded-3xl border border-slate-200 shadow-sm flex items-center justify-between">
                <div className="flex items-center space-x-4">
                  <div className="bg-blue-100 p-3 rounded-2xl text-blue-600">
                    <CreditCard size={24} />
                  </div>
                  <div>
                    <h3 className="font-bold text-slate-800">GCash Verified</h3>
                    <p className="text-sm text-slate-500">Your payments are secured by Escrow</p>
                  </div>
                </div>
                <div className="text-emerald-500">
                  <ShieldCheck size={28} />
                </div>
             </div>
          </div>
        )}
      </main>

      {/* Bottom Mobile Navigation */}
      <nav className="fixed bottom-0 left-0 right-0 bg-white border-t border-slate-200 px-6 py-3 flex justify-between items-center z-50 lg:hidden">
        <button 
          onClick={() => setActiveTab('browse')}
          className={`flex flex-col items-center space-y-1 transition-colors ${activeTab === 'browse' ? 'text-emerald-600' : 'text-slate-400'}`}
        >
          <Search size={22} />
          <span className="text-[10px] font-bold uppercase">Browse</span>
        </button>
        <button 
          onClick={() => setActiveTab('dashboard')}
          className={`flex flex-col items-center space-y-1 transition-colors ${activeTab === 'dashboard' ? 'text-emerald-600' : 'text-slate-400'}`}
        >
          <LayoutDashboard size={22} />
          <span className="text-[10px] font-bold uppercase">Dashboard</span>
        </button>
        <div className="relative -top-6">
          <button className="bg-emerald-600 text-white p-4 rounded-full shadow-xl shadow-emerald-600/40 transform active:scale-95 transition-transform">
            <PlusCircle size={28} />
          </button>
        </div>
        <button 
          onClick={() => setActiveTab('profile')}
          className={`flex flex-col items-center space-y-1 transition-colors ${activeTab === 'profile' ? 'text-emerald-600' : 'text-slate-400'}`}
        >
          <UserIcon size={22} />
          <span className="text-[10px] font-bold uppercase">Profile</span>
        </button>
        <button className="flex flex-col items-center space-y-1 text-slate-400">
          <LogOut size={22} />
          <span className="text-[10px] font-bold uppercase">Exit</span>
        </button>
      </nav>

      {/* Bid Modal (Simplified) */}
      {showBidModal && (
        <div className="fixed inset-0 z-[60] flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-sm">
          <div className="bg-white rounded-3xl w-full max-w-md overflow-hidden shadow-2xl">
            <div className="p-6 border-b border-slate-100 flex justify-between items-center">
              <h3 className="text-xl font-bold text-slate-900">Place Your Bid</h3>
              <button onClick={() => setShowBidModal(null)} className="text-slate-400 hover:text-slate-600">&times;</button>
            </div>
            <div className="p-6 space-y-4">
              <div>
                <label className="block text-sm font-bold text-slate-400 uppercase mb-2">Bid Amount (PHP)</label>
                <div className="relative">
                  <span className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-400 font-bold">₱</span>
                  <input 
                    type="number" 
                    defaultValue={jobs.find(j => j.id === showBidModal)?.budget}
                    className="w-full pl-10 pr-4 py-3 bg-slate-50 border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-emerald-500/20 focus:border-emerald-500 font-bold"
                  />
                </div>
              </div>
              <div>
                <label className="block text-sm font-bold text-slate-400 uppercase mb-2">Proposal Message</label>
                <textarea 
                  rows={4}
                  placeholder="Tell the employer why you are the best fit for this gig..."
                  className="w-full px-4 py-3 bg-slate-50 border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-emerald-500/20 focus:border-emerald-500"
                ></textarea>
              </div>
              <div className="bg-emerald-50 p-4 rounded-xl border border-emerald-100 flex items-start space-x-3">
                <ShieldCheck className="text-emerald-600 shrink-0 mt-0.5" size={20} />
                <p className="text-xs text-emerald-800 leading-relaxed font-medium">
                  WorkWise Escrow ensures your payment is safe. Funds are held by us and released to you only when the job is completed and approved.
                </p>
              </div>
            </div>
            <div className="p-6 bg-slate-50 flex gap-3">
              <button 
                onClick={() => setShowBidModal(null)}
                className="flex-1 px-4 py-3 border border-slate-200 text-slate-600 rounded-xl font-bold hover:bg-slate-100 transition-colors"
              >
                Cancel
              </button>
              <button 
                onClick={() => handlePlaceBid(showBidModal, 500, "Bid placed via demo")}
                className="flex-[2] bg-emerald-600 text-white font-bold py-3 rounded-xl shadow-lg shadow-emerald-600/20 hover:bg-emerald-700 transition-colors"
              >
                Submit Bid
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
