import React, { useState, useEffect, useRef } from 'react';
import { ChevronDown, ChevronRight, ExternalLink, Mail, Send, ChevronLeft } from 'lucide-react';

interface Question {
  id: string;
  question: string;
  answer: string;
  linkedQuestions: Array<{
    text: string;
    targetQuestion: string;
  }>;
}

interface CategoryItem {
  id: string;
  title: string;
}

interface Category {
  id: string;
  title: string;
  items: CategoryItem[];
  questions: Question[];
}

interface Content {
  categories: Category[];
  header: {
    title: string;
    shopButtonText: string;
  };
  welcome: {
    title: string;
    description: string;
  };
  aiSection: {
    placeholder: string;
  };
  howTo?: {
    title: string;
    description: string;
  };
  contact?: {
    title: string;
    description: string;
    email: string;
  };
  categoryContents: Record<string, {
    title: string;
    questions: Question[];
  }>;
}

type CategoryContent = {
  title: string;
  questions?: Question[];
  hasSubcategories?: boolean;
};

type ContentData = {
  header: {
    title: string;
    shopButtonText: string;
  };
  welcome: {
    title: string;
    description: string;
  };
  aiSection: {
    placeholder: string;
  };
  categories: Category[];
  howTo: {
    title: string;
    description: string;
  };
  contact: {
    title: string;
    description: string;
    email: string;
    partnerInfo: string;
  };
  categoryContents: {
    [key: string]: CategoryContent;
  };
};

function App() {
  const [selectedCategory, setSelectedCategory] = useState<string | null>(null);
  const [selectedItem, setSelectedItem] = useState<string | null>(null);
  const [content, setContent] = useState<Content | null>(null);
  const [expandedCategories, setExpandedCategories] = useState<Set<string>>(new Set());
  const [currentQuestions, setCurrentQuestions] = useState<Question[]>([]);
  const questionsRef = useRef<Record<string, HTMLDivElement>>({});
  const [aiQuestion, setAiQuestion] = useState('');
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    loadContent();
  }, []);

  const loadContent = async () => {
    try {
      setIsLoading(true);
      const response = await fetch('/cms/data/content.json');
      if (!response.ok) {
        throw new Error(`HTTP error! status: ${response.status}`);
      }
      const data = await response.json();
      
      // Añadir valores por defecto para los campos requeridos
      const defaultContent = {
        header: {
          title: "OKAPI Produktinformationen",
          shopButtonText: "Zum OKAPI Shop"
        },
        welcome: {
          title: "Willkommen im OKAPI FAQ-Bereich!",
          description: "Hier finden Sie Antworten auf häufig gestellte Fragen zu unseren Produkten und Services."
        },
        aiSection: {
          placeholder: "Stellen Sie uns Ihre Frage zu OKAPI Produkten"
        },
        howTo: {
          title: "Wie können wir Ihnen helfen?",
          description: "Wählen Sie eine Kategorie aus der linken Seitenleiste oder nutzen Sie die Suchfunktion."
        },
        contact: {
          title: "Kontakt",
          description: "Haben Sie weitere Fragen? Kontaktieren Sie uns!",
          email: "info@okapi-online.de"
        }
      };

      // Procesar los datos
      const processedData = {
        ...defaultContent,
        ...data,
        categories: data.categories.map((category: any) => {
          // Asegurarse de que cada categoría tenga un ID y título
          const processedCategory = {
            id: category.id || `category_${Math.random().toString(36).substr(2, 9)}`,
            title: category.title || '',
            items: [],
            questions: []
          };

          // Procesar las preguntas de la categoría
          if (Array.isArray(category.questions)) {
            processedCategory.questions = category.questions.map((q: any, qIndex: number) => ({
              id: q.id || `${processedCategory.id}_q${qIndex}`,
              question: q.question || '',
              answer: q.answer || '',
              linkedQuestions: Array.isArray(q.linkedQuestions) ? q.linkedQuestions : []
            }));
          }

          // Procesar los items de la categoría
          if (Array.isArray(category.items)) {
            processedCategory.items = category.items.map((item: any, index: number) => {
              const itemId = `${processedCategory.id}_${index}`;
              return {
                id: itemId,
                title: typeof item === 'string' ? item : (item.title || '')
              };
            });
          }

          return processedCategory;
        }),
        categoryContents: {}
      };

      // Procesar los contenidos de las categorías
      processedData.categories.forEach((category: Category) => {
        // Añadir contenido de la categoría principal
        processedData.categoryContents[category.id] = {
          title: category.title,
          questions: category.questions
        };

        // Añadir contenido para cada item
        category.items.forEach((item: CategoryItem, index: number) => {
          const itemId = `${category.id}_${index}`;
          processedData.categoryContents[itemId] = {
            title: item.title,
            questions: [] // Si hay preguntas específicas para los items, se pueden añadir aquí
          };
        });
      });

      console.log('Content processed:', processedData);
      setContent(processedData);
    } catch (error) {
      console.error('Error loading content:', error);
      setError('Error loading content. Please try again later.');
    } finally {
      setIsLoading(false);
    }
  };

  const handleCategoryClick = (categoryId: string) => {
    // Si la categoría clickeada es la misma que está seleccionada, solo toggle su estado
    if (categoryId === selectedCategory) {
      const newExpanded = new Set(expandedCategories);
      if (newExpanded.has(categoryId)) {
        newExpanded.delete(categoryId);
      } else {
        newExpanded.add(categoryId);
      }
      setExpandedCategories(newExpanded);
    } else {
      // Si es una categoría diferente, cerrar todas y abrir solo la nueva
      setExpandedCategories(new Set([categoryId]));
      setSelectedCategory(categoryId);
      setSelectedItem(null);
    }

    // Buscar el contenido de la categoría
    const categoryContent = content?.categoryContents[categoryId];
    if (categoryContent && categoryContent.questions) {
      setCurrentQuestions(categoryContent.questions);
    }
  };

  const handleItemClick = (categoryId: string, itemIndex: number) => {
    const itemId = `${categoryId}_${itemIndex}`;
    setSelectedItem(itemId);
    setSelectedCategory(categoryId);

    // Find and set questions for this item
    const categoryContent = content?.categoryContents[itemId];
    if (categoryContent && categoryContent.questions) {
      const questionsWithIds = categoryContent.questions.map((q, index) => ({
        ...q,
        id: `${itemId}_q${index}`
      }));
      setCurrentQuestions(questionsWithIds);
    }
  };

  const scrollToQuestion = (targetQuestion: string) => {
    // Find the question in all categories
    let foundQuestion = false;
    content?.categories.forEach(category => {
      const question = category.questions.find(q => q.question === targetQuestion);
      if (question && !foundQuestion) {
        foundQuestion = true;
        // Expand the category if needed
        setExpandedCategories(new Set(expandedCategories).add(category.id));
        setSelectedCategory(category.id);
        setSelectedItem(null);
        setCurrentQuestions(category.questions);
        
        // Wait for state updates and DOM to render
        setTimeout(() => {
          const element = questionsRef.current[question.id];
          if (element) {
            element.scrollIntoView({ behavior: 'smooth', block: 'start' });
            // Add highlight effect
            element.classList.add('highlight');
            setTimeout(() => element.classList.remove('highlight'), 2000);
          }
        }, 100);
      }
    });
  };

  const renderAnswer = (answer: string, linkedQuestions?: Array<{ text: string, targetQuestion: string }>) => {
    if (!linkedQuestions || linkedQuestions.length === 0) {
      // Mejorar el formato del texto dividiendo en párrafos
      const formattedAnswer = answer
        .split(/\n\s*\n/) // Dividir por líneas vacías
        .map(paragraph => paragraph.trim())
        .filter(paragraph => paragraph.length > 0)
        .map(paragraph => `<p class="mb-6 leading-relaxed">${paragraph}</p>`)
        .join('');
      
      return <div className="answer-content prose prose-blue max-w-none" dangerouslySetInnerHTML={{ __html: formattedAnswer }} />;
    }

    let processedAnswer = answer;
    
    // Procesar los enlaces como antes...
    const escapeRegExp = (string: string) => {
      return string.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
    };

    const sortedLinks = [...linkedQuestions].sort((a, b) => b.text.length - a.text.length);

    sortedLinks.forEach(({ text, targetQuestion }) => {
      if (
        !text.includes('@') && 
        !text.includes('http') && 
        !text.match(/^[.,!?;:]$/) &&
        text.length > 2 && 
        !text.match(/^(von|der|die|das|und|oder)$/i)
      ) {
        const regex = new RegExp(`\\b${escapeRegExp(text)}\\b`, 'g');
        processedAnswer = processedAnswer.replace(
          regex,
          `<a href="#" class="question-link" data-target="${targetQuestion}">${text}</a>`
        );
      }
    });

    // Mejorar el formato del texto con párrafos
    processedAnswer = processedAnswer
      .split(/\n\s*\n/) // Dividir por líneas vacías
      .map(paragraph => paragraph.trim())
      .filter(paragraph => paragraph.length > 0)
      .map(paragraph => `<p class="mb-6 leading-relaxed">${paragraph}</p>`)
      .join('');

    return (
      <div 
        className="answer-content prose prose-blue max-w-none" 
        dangerouslySetInnerHTML={{ __html: processedAnswer }}
        onClick={(e) => {
          const target = e.target as HTMLElement;
          if (target.classList.contains('question-link')) {
            e.preventDefault();
            const targetQuestion = target.getAttribute('data-target');
            if (targetQuestion) {
              scrollToQuestion(targetQuestion);
            }
          }
        }}
      />
    );
  };

  const handleAiSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    console.log('AI Question:', aiQuestion);
    setAiQuestion('');
  };

  const ensureAbsoluteLinks = (html: string) => {
    return html.replace(
      /href="([^"]+)"/g,
      (match, p1) => {
        if (p1.startsWith('http://') || p1.startsWith('https://') || p1.startsWith('mailto:')) {
          return match;
        }
        return `href="https://${p1}"`;
      }
    );
  };

  if (isLoading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-gray-100">
        <div className="text-xl text-blue-900">Loading...</div>
      </div>
    );
  }

  if (!content) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-gray-100">
        <div className="text-xl text-red-600">Error loading content. Please try again later.</div>
      </div>
    );
  }

  const renderMainContent = () => {
    if (isLoading) {
      return <div className="text-center py-8">Loading...</div>;
    }

    if (!content) {
      return <div className="text-center py-8">No content available</div>;
    }

    let contentToShow = null;
    if (selectedCategory && selectedItem) {
      contentToShow = content.categoryContents[selectedItem];
    } else if (selectedCategory) {
      contentToShow = content.categoryContents[selectedCategory];
    }

    return (
      <div className="space-y-8">
        {contentToShow && contentToShow.questions ? (
          <div className="space-y-4">
            <button
              onClick={() => setSelectedCategory(null)}
              className="flex items-center text-blue-600 hover:text-blue-700 mb-4"
            >
              <ChevronLeft className="w-4 h-4 mr-1" />
              Back
            </button>
            <h2 className="text-2xl font-bold text-blue-900 mb-4">
              {contentToShow.title}
            </h2>
            {contentToShow.questions.map((q: Question, index: number) => {
              const questionId = `${selectedItem || selectedCategory}_q${index}`;
              return (
                <div 
                  key={questionId} 
                  ref={el => { if (el) questionsRef.current[questionId] = el; }}
                  className="border rounded-lg overflow-hidden mb-4 question-container"
                >
                  <button
                    onClick={() => handleQuestionClick(questionId)}
                    className="w-full px-6 py-4 bg-white hover:bg-gray-50 flex items-center justify-between"
                  >
                    <h3 className="font-medium text-blue-900">{q.question}</h3>
                    {expandedCategories.has(questionId) ? 
                      <ChevronDown className="w-5 h-5 text-blue-900" /> : 
                      <ChevronRight className="w-5 h-5 text-blue-900" />
                    }
                  </button>
                  {expandedCategories.has(questionId) && (
                    <div className="px-6 py-4 bg-gray-50 border-t">
                      {renderAnswer(q.answer, q.linkedQuestions)}
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        ) : (
          <>
            <div className="mb-8">
              <h2 className="text-2xl font-bold text-blue-900 mb-4">
                {content.howTo?.title}
              </h2>
              <p className="text-gray-600">
                {content.howTo?.description}
              </p>
            </div>
            
            <div className="border-t pt-8">
              <h3 className="text-xl font-bold text-blue-900 mb-4">
                {content.contact?.title}
              </h3>
              <p className="text-gray-600 mb-6">
                {content.contact?.description}
              </p>
              <div className="bg-gray-50 p-6 rounded-lg">
                <div className="flex items-center space-x-2 text-blue-900 mb-4">
                  <Mail className="w-5 h-5" />
                  <a href={`mailto:${content.contact?.email}`} className="hover:underline">
                    {content.contact?.email}
                  </a>
                </div>
                <p className="text-gray-600">
                  Weitere Informationen finden Sie auch auf unserem Partner-Portal: 
                  <a href="https://wissen.sanoanimal.de" className="text-blue-600 hover:underline ml-1" target="_blank" rel="noopener noreferrer">
                    wissen.sanoanimal.de
                  </a>
                </p>
              </div>
            </div>
          </>
        )}
      </div>
    );
  };

  const renderSidebar = () => {
    if (!content) return null;

    return (
      <nav>
        {content.categories.map((category) => (
          <div key={category.id} className="mb-2">
            <button
              onClick={() => handleCategoryClick(category.id)}
              className={`w-full text-left px-4 py-3 rounded-md font-medium transition-colors flex items-center justify-between
                ${selectedCategory === category.id ? 'bg-blue-100 text-blue-900' : 'text-blue-900 hover:bg-gray-100'}`}
            >
              <span>{category.title}</span>
              {category.items.length > 0 && (
                expandedCategories.has(category.id) ? 
                  <ChevronDown className="w-5 h-5 text-blue-900" /> : 
                  <ChevronRight className="w-5 h-5 text-blue-900" />
              )}
            </button>
            
            {category.items.length > 0 && (
              <div className={`category-items ${expandedCategories.has(category.id) ? 'expanded' : ''}`}>
                <div className="ml-4">
                  {category.items.map((item, index) => {
                    const itemId = `${category.id}_${index}`;
                    const itemContent = content.categoryContents[itemId];
                    return (
                      <button
                        key={index}
                        onClick={() => handleItemClick(category.id, index)}
                        className={`category-item w-full text-left px-4 py-2 rounded-md mb-1 transition-colors
                          ${selectedItem === itemId ? 'bg-blue-100 text-blue-900' : 'text-gray-600 hover:bg-gray-100'}`}
                      >
                        {item.title}
                      </button>
                    );
                  })}
                </div>
              </div>
            )}
          </div>
        ))}
      </nav>
    );
  };

  const handleQuestionClick = (questionId: string) => {
    // Cerrar todas las preguntas excepto la actual
    const newExpanded = new Set<string>();
    if (!expandedCategories.has(questionId)) {
      newExpanded.add(questionId);
    }
    setExpandedCategories(newExpanded);
  };

  return (
    <div className="min-h-screen bg-gray-50">
      {isLoading ? (
        <div className="flex items-center justify-center min-h-screen">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-900"></div>
        </div>
      ) : error ? (
        <div className="flex items-center justify-center min-h-screen">
          <div className="text-red-600 text-center p-4 bg-white rounded-lg shadow">
            <p className="font-medium">{error}</p>
            <button 
              onClick={() => { setError(null); loadContent(); }}
              className="mt-4 px-4 py-2 bg-blue-600 text-white rounded hover:bg-blue-700 transition-colors"
            >
              Try Again
            </button>
          </div>
        </div>
      ) : (
        <div className="w-full">
          {/* Header */}
          <header className="w-full bg-white shadow-md">
            <div className="max-w-[1920px] mx-auto px-4 py-4 flex items-center justify-between">
              <div className="flex items-center space-x-2 text-blue-900 font-bold text-2xl">
                <span>{content?.header?.title}</span>
              </div>

              <a
                href="#"
                className="bg-orange-500 hover:bg-orange-600 text-white px-6 py-2 rounded-lg transition-colors duration-200 flex items-center space-x-2"
                target="_blank"
                rel="noopener noreferrer"
              >
                <span>{content?.header?.shopButtonText}</span>
                <ExternalLink className="w-4 h-4" />
              </a>
            </div>
          </header>

          {/* Hero Section with Search - Always show */}
          <div className="w-full bg-blue-900 py-16">
            <div className="max-w-[1920px] mx-auto px-4">
              <div className="text-center mb-8">
                <h1 className="text-4xl font-bold text-white mb-4">
                  {content?.welcome?.title}
                </h1>
                <p className="text-blue-100 max-w-2xl mx-auto">
                  {content?.welcome?.description}
                </p>
              </div>

              {/* AI Assistant */}
              <div className="max-w-2xl mx-auto">
                <div className="bg-white rounded-lg shadow-lg p-4">
                  <form onSubmit={handleAiSubmit} className="relative">
                    <input
                      type="text"
                      placeholder={content?.aiSection?.placeholder || "Stellen Sie uns Ihre Frage..."}
                      className="w-full p-3 pr-12 border border-gray-200 rounded-md resize-none focus:outline-none focus:ring-2 focus:ring-blue-500"
                      value={aiQuestion}
                      onChange={(e) => setAiQuestion(e.target.value)}
                    />
                    <button
                      type="submit"
                      className="absolute right-3 top-1/2 -translate-y-1/2 p-2 bg-blue-900 text-white rounded-md hover:bg-blue-800 transition-colors duration-200"
                      aria-label="Send question"
                    >
                      <Send className="w-5 h-5" />
                    </button>
                  </form>
                </div>
              </div>
            </div>
          </div>

          {/* Main Content */}
          <main className="w-full bg-gray-50 py-8">
            <div className="max-w-[1920px] mx-auto px-4">
              <div className="flex gap-8">
                {/* Sidebar Navigation */}
                <div className="w-80 flex-shrink-0">
                  <div className="bg-white rounded-lg shadow-md p-6">
                    {renderSidebar()}
                  </div>
                </div>

                {/* Main Content Area */}
                <div className="flex-1 bg-white rounded-lg shadow-md p-8">
                  {renderMainContent()}
                </div>
              </div>
            </div>
          </main>

          {/* Footer */}
          <footer className="w-full bg-blue-900 text-white mt-12">
            <div className="max-w-[1920px] mx-auto px-4 py-8">
              <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
                <div>
                  <h4 className="font-bold text-lg mb-4">Kontakt</h4>
                  <p className="mb-2">OKAPI GmbH</p>
                  <p className="mb-2">Geschäftsführer: Dr. Stephanie Wiesenbach</p>
                  <p className="mb-2">Siemensstraße 1-3</p>
                  <p className="mb-2">35394 Gießen</p>
                  <p className="mb-2">Deutschland</p>
                  <p className="mb-2">Tel.: +49 (0) 6441 44599-0</p>
                  <p>E-Mail: info@okapi-online.de</p>
                </div>
                <div>
                  <h4 className="font-bold text-lg mb-4">Öffnungszeiten</h4>
                  <p className="mb-2">Mo-Do: 8:00-16:30 Uhr</p>
                  <p>Fr: 8:00-14:00 Uhr</p>
                </div>
                <div>
                  <h4 className="font-bold text-lg mb-4">Rechtliches</h4>
                  <p className="mb-2">USt-IdNr.: DE 262 704 677</p>
                  <p className="mb-2">Handelsregister: HRB 5866</p>
                  <p className="mb-2">Registergericht: Amtsgericht Gießen</p>
                </div>
              </div>
            </div>
          </footer>
        </div>
      )}
    </div>
  );
}

export default App;

// Add this to make scrollToQuestion available globally
declare global {
  interface Window {
    scrollToQuestion: (targetQuestion: string) => void;
  }
}
window.scrollToQuestion = (targetQuestion: string) => {
  const event = new CustomEvent('scrollToQuestion', { detail: targetQuestion });
  window.dispatchEvent(event);
};